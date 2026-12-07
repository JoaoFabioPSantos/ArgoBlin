package argo

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"path/filepath"
	"strconv"
	"strings"

	"argoblin/api/internal/httpx"
	"argoblin/api/internal/permissions"
	"argoblin/api/internal/storage"
)

type Handler struct {
	db      *sql.DB
	perm    *permissions.Service
	storage *storage.LocalDriver
}

func NewHandler(db *sql.DB, perm *permissions.Service, store *storage.LocalDriver) *Handler {
	return &Handler{
		db:      db,
		perm:    perm,
		storage: store,
	}
}

func genID(prefix string) (string, error) {
	b := make([]byte, 8)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return prefix + "_" + hex.EncodeToString(b), nil
}

func (h *Handler) authProfile(w http.ResponseWriter, r *http.Request) (string, bool) {
	profileID := httpx.ProfileIDFromRequest(r)
	if profileID == "" {
		httpx.WriteJSON(w, http.StatusUnauthorized, map[string]string{"error": "perfil não identificado"})
		return "", false
	}
	var exists int
	if err := h.db.QueryRow(`SELECT COUNT(1) FROM profiles WHERE id = ?`, profileID).Scan(&exists); err != nil || exists == 0 {
		httpx.WriteJSON(w, http.StatusUnauthorized, map[string]string{"error": "perfil inválido"})
		return "", false
	}
	return profileID, true
}

func (h *Handler) requirePerm(w http.ResponseWriter, profileID, permKey string) bool {
	ok, err := h.perm.HasPermission(profileID, permKey)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao verificar permissão"})
		return false
	}
	if !ok {
		httpx.WriteJSON(w, http.StatusForbidden, map[string]string{"error": "permissão negada: " + permKey})
		return false
	}
	return true
}

func (h *Handler) GetState(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok {
		return
	}

	expeditionID := strings.TrimSpace(r.URL.Query().Get("expedition_id"))
	characterID := strings.TrimSpace(r.URL.Query().Get("character_id"))

	// Lista expedições
	expRows, err := h.db.Query(`
		SELECT id, name, description, status, created_by, created_at
		FROM argo_expeditions
		ORDER BY created_at ASC
	`)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar expedições"})
		return
	}
	defer expRows.Close()

	expeditions := make([]Expedition, 0)
	for expRows.Next() {
		var e Expedition
		if err := expRows.Scan(&e.ID, &e.Name, &e.Description, &e.Status, &e.CreatedBy, &e.CreatedAt); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler expedição"})
			return
		}
		expeditions = append(expeditions, e)
	}

	if expeditionID == "" && len(expeditions) > 0 {
		expeditionID = expeditions[0].ID
	}

	// Lista personagens da expedição
	charRows, err := h.db.Query(`
		SELECT c.id, c.expedition_id, c.profile_id, p.display_name, c.name, c.notes, c.is_active, c.created_at
		FROM argo_characters c
		INNER JOIN profiles p ON p.id = c.profile_id
		WHERE c.expedition_id = ?
		ORDER BY c.created_at ASC
	`, expeditionID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar personagens"})
		return
	}
	defer charRows.Close()

	characters := make([]Character, 0)
	myCharacters := make([]Character, 0)
	for charRows.Next() {
		var c Character
		var activeInt int
		if err := charRows.Scan(
			&c.ID, &c.ExpeditionID, &c.ProfileID, &c.ProfileName, &c.Name, &c.Notes, &activeInt, &c.CreatedAt,
		); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler personagem"})
			return
		}
		c.IsActive = activeInt == 1
		characters = append(characters, c)
		if c.ProfileID == profileID {
			myCharacters = append(myCharacters, c)
		}
	}

	if characterID == "" {
		if len(myCharacters) > 0 {
			characterID = myCharacters[0].ID
		} else if len(characters) > 0 {
			characterID = characters[0].ID
		}
	}

	// Moedas da expedição com total distribuído e saldo restante do teto
	currRows, err := h.db.Query(`
		SELECT
			cur.id,
			cur.expedition_id,
			cur.code,
			cur.name,
			cur.symbol,
			cur.total_supply,
			COALESCE((SELECT SUM(wb.balance) FROM argo_wallet_balances wb WHERE wb.currency_id = cur.id), 0) AS distributed,
			cur.created_at
		FROM argo_currencies cur
		WHERE cur.expedition_id = ?
		ORDER BY cur.created_at ASC
	`, expeditionID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar moedas"})
		return
	}
	defer currRows.Close()

	currencies := make([]Currency, 0)
	for currRows.Next() {
		var cu Currency
		if err := currRows.Scan(
			&cu.ID, &cu.ExpeditionID, &cu.Code, &cu.Name, &cu.Symbol, &cu.TotalSupply, &cu.Distributed, &cu.CreatedAt,
		); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler moeda"})
			return
		}
		cu.RemainingSupply = cu.TotalSupply - cu.Distributed
		if cu.RemainingSupply < 0 {
			cu.RemainingSupply = 0
		}
		currencies = append(currencies, cu)
	}

	// Carteira (resumo com ícones) do personagem ativo
	wallet := make([]WalletBalance, 0)
	if characterID != "" {
		wRows, err := h.db.Query(`
			SELECT
				cur.id,
				cur.code,
				cur.name,
				cur.symbol,
				COALESCE(wb.balance, 0)
			FROM argo_currencies cur
			LEFT JOIN argo_wallet_balances wb
				ON wb.currency_id = cur.id AND wb.character_id = ?
			WHERE cur.expedition_id = ?
			ORDER BY cur.created_at ASC
		`, characterID, expeditionID)
		if err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao carregar carteira"})
			return
		}
		defer wRows.Close()
		for wRows.Next() {
			var wb WalletBalance
			if err := wRows.Scan(&wb.CurrencyID, &wb.CurrencyCode, &wb.CurrencyName, &wb.Symbol, &wb.Balance); err != nil {
				httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler carteira"})
				return
			}
			wallet = append(wallet, wb)
		}
	}

	// Lojas da expedição
	shopRows, err := h.db.Query(`
		SELECT id, expedition_id, name, description, is_open, created_at
		FROM argo_shops
		WHERE expedition_id = ?
		ORDER BY created_at ASC
	`, expeditionID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar lojas"})
		return
	}
	defer shopRows.Close()

	shops := make([]Shop, 0)
	for shopRows.Next() {
		var s Shop
		var openInt int
		if err := shopRows.Scan(&s.ID, &s.ExpeditionID, &s.Name, &s.Description, &openInt, &s.CreatedAt); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler loja"})
			return
		}
		s.IsOpen = openInt == 1
		shops = append(shops, s)
	}

	// Itens da expedição (à venda nas lojas com quantity > 0 ou no inventário de personagens)
	itemRows, err := h.db.Query(`
		SELECT
			i.id,
			i.expedition_id,
			i.shop_id,
			i.owner_character_id,
			COALESCE(c.name, ''),
			i.name,
			i.physical_desc,
			i.game_desc,
			i.quantity,
			i.storage_key,
			i.image_mime,
			i.price_currency_id,
			COALESCE(cur.code, ''),
			COALESCE(cur.symbol, ''),
			i.price_amount,
			i.created_at,
			i.updated_at
		FROM argo_items i
		LEFT JOIN argo_characters c ON c.id = i.owner_character_id
		LEFT JOIN argo_currencies cur ON cur.id = i.price_currency_id
		WHERE i.expedition_id = ? AND i.quantity > 0
		ORDER BY i.created_at DESC
	`, expeditionID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar itens"})
		return
	}
	defer itemRows.Close()

	allItems := make([]Item, 0)
	shopItems := make([]Item, 0)
	inventory := make([]Item, 0)

	for itemRows.Next() {
		var it Item
		var shopID, ownerID, priceCurrID sql.NullString
		var storageKey string
		if err := itemRows.Scan(
			&it.ID, &it.ExpeditionID, &shopID, &ownerID, &it.OwnerCharacterName,
			&it.Name, &it.PhysicalDesc, &it.GameDesc, &it.Quantity,
			&storageKey, &it.ImageMime, &priceCurrID, &it.PriceCurrencyCode, &it.PriceSymbol, &it.PriceAmount,
			&it.CreatedAt, &it.UpdatedAt,
		); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler item"})
			return
		}
		if shopID.Valid {
			v := shopID.String
			it.ShopID = &v
		}
		if ownerID.Valid {
			v := ownerID.String
			it.OwnerCharacterID = &v
		}
		if priceCurrID.Valid {
			v := priceCurrID.String
			it.PriceCurrencyID = &v
		}
		it.HasImage = strings.TrimSpace(storageKey) != ""

		allItems = append(allItems, it)
		if it.ShopID != nil {
			shopItems = append(shopItems, it)
		}
		if characterID != "" && it.OwnerCharacterID != nil && *it.OwnerCharacterID == characterID {
			inventory = append(inventory, it)
		}
	}

	// Trocas da expedição
	tradeRows, err := h.db.Query(`
		SELECT
			t.id,
			t.expedition_id,
			t.from_character_id,
			fc.name,
			t.to_character_id,
			tc.name,
			t.offered_item_id,
			COALESCE(it.name, ''),
			t.offered_quantity,
			t.currency_id,
			COALESCE(cur.code, ''),
			COALESCE(cur.symbol, ''),
			t.currency_amount,
			t.symbolic_note,
			t.status,
			t.created_at,
			t.resolved_at
		FROM argo_trades t
		INNER JOIN argo_characters fc ON fc.id = t.from_character_id
		INNER JOIN argo_characters tc ON tc.id = t.to_character_id
		LEFT JOIN argo_items it ON it.id = t.offered_item_id
		LEFT JOIN argo_currencies cur ON cur.id = t.currency_id
		WHERE t.expedition_id = ?
		ORDER BY t.created_at DESC
	`, expeditionID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar trocas"})
		return
	}
	defer tradeRows.Close()

	trades := make([]Trade, 0)
	for tradeRows.Next() {
		var tr Trade
		var offItemID, currID, resolved sql.NullString
		if err := tradeRows.Scan(
			&tr.ID, &tr.ExpeditionID, &tr.FromCharacterID, &tr.FromCharacterName,
			&tr.ToCharacterID, &tr.ToCharacterName, &offItemID, &tr.OfferedItemName, &tr.OfferedQuantity,
			&currID, &tr.CurrencyCode, &tr.CurrencySymbol, &tr.CurrencyAmount,
			&tr.SymbolicNote, &tr.Status, &tr.CreatedAt, &resolved,
		); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler troca"})
			return
		}
		if offItemID.Valid {
			v := offItemID.String
			tr.OfferedItemID = &v
		}
		if currID.Valid {
			v := currID.String
			tr.CurrencyID = &v
		}
		if resolved.Valid {
			v := resolved.String
			tr.ResolvedAt = &v
		}
		trades = append(trades, tr)
	}

	// Anotações pessoais do personagem ativo
	notes := make([]PlayerNote, 0)
	if characterID != "" {
		nRows, err := h.db.Query(`
			SELECT id, character_id, item_id, title, content, updated_at
			FROM argo_player_notes
			WHERE character_id = ?
			ORDER BY updated_at DESC
		`, characterID)
		if err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar anotações"})
			return
		}
		defer nRows.Close()
		for nRows.Next() {
			var n PlayerNote
			var itemID sql.NullString
			if err := nRows.Scan(&n.ID, &n.CharacterID, &itemID, &n.Title, &n.Content, &n.UpdatedAt); err != nil {
				httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler anotação"})
				return
			}
			if itemID.Valid {
				v := itemID.String
				n.ItemID = &v
			}
			notes = append(notes, n)
		}
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{
		"expedition_id": expeditionID,
		"character_id":  characterID,
		"expeditions":   expeditions,
		"characters":    characters,
		"my_characters": myCharacters,
		"currencies":    currencies,
		"wallet":        wallet,
		"shops":         shops,
		"shop_items":    shopItems,
		"inventory":     inventory,
		"all_items":     allItems,
		"trades":        trades,
		"notes":         notes,
	})
}

func (h *Handler) CreateExpedition(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok || !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	var req CreateExpeditionRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}
	name := strings.TrimSpace(req.Name)
	if name == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "nome da expedição é obrigatório"})
		return
	}

	id, err := genID("exp")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao gerar id"})
		return
	}

	_, err = h.db.Exec(`
		INSERT INTO argo_expeditions (id, name, description, status, created_by)
		VALUES (?, ?, ?, 'active', ?)
	`, id, name, strings.TrimSpace(req.Description), profileID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao criar expedição"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]string{"id": id, "name": name})
}

func (h *Handler) CreateCharacter(w http.ResponseWriter, r *http.Request) {
	callerID, ok := h.authProfile(w, r)
	if !ok {
		return
	}

	var req CreateCharacterRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	expID := strings.TrimSpace(req.ExpeditionID)
	name := strings.TrimSpace(req.Name)
	targetProfileID := strings.TrimSpace(req.ProfileID)
	if targetProfileID == "" {
		targetProfileID = callerID
	} else if targetProfileID != callerID {
		if !h.requirePerm(w, callerID, "argo.manage_items") {
			return
		}
	}

	if expID == "" || name == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "expedição e nome do personagem são obrigatórios"})
		return
	}

	id, err := genID("chr")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao gerar id"})
		return
	}

	_, err = h.db.Exec(`
		INSERT INTO argo_characters (id, expedition_id, profile_id, name, notes, is_active)
		VALUES (?, ?, ?, ?, ?, 1)
	`, id, expID, targetProfileID, name, strings.TrimSpace(req.Notes))
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao criar personagem"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]string{"id": id, "name": name})
}

func (h *Handler) CreateCurrency(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok || !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	var req CreateCurrencyRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	expID := strings.TrimSpace(req.ExpeditionID)
	code := strings.ToUpper(strings.TrimSpace(req.Code))
	name := strings.TrimSpace(req.Name)
	symbol := strings.TrimSpace(req.Symbol)
	if symbol == "" {
		symbol = "◈"
	}
	if expID == "" || code == "" || name == "" || req.TotalSupply < 0 {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "dados de moeda inválidos"})
		return
	}

	id, err := genID("cur")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao gerar id"})
		return
	}

	_, err = h.db.Exec(`
		INSERT INTO argo_currencies (id, expedition_id, code, name, symbol, total_supply, created_by)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`, id, expID, code, name, symbol, req.TotalSupply, profileID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao criar moeda (verifique se o código já existe na expedição)"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]any{"id": id, "code": code, "total_supply": req.TotalSupply})
}

func (h *Handler) DistributeCurrency(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok || !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	currencyID := strings.TrimSpace(r.PathValue("id"))
	var req DistributeCurrencyRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}
	if currencyID == "" || strings.TrimSpace(req.CharacterID) == "" || req.Amount == 0 {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "personagem e valor diferente de zero são obrigatórios"})
		return
	}

	tx, err := h.db.Begin()
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao iniciar transação"})
		return
	}
	defer tx.Rollback()

	var totalSupply, distributed int64
	err = tx.QueryRow(`
		SELECT
			cur.total_supply,
			COALESCE((SELECT SUM(wb.balance) FROM argo_wallet_balances wb WHERE wb.currency_id = cur.id), 0)
		FROM argo_currencies cur
		WHERE cur.id = ?
	`, currencyID).Scan(&totalSupply, &distributed)
	if err == sql.ErrNoRows {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "moeda não encontrada"})
		return
	}
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao consultar moeda"})
		return
	}

	var currentBal int64
	err = tx.QueryRow(`
		SELECT balance FROM argo_wallet_balances WHERE character_id = ? AND currency_id = ?
	`, req.CharacterID, currencyID).Scan(&currentBal)
	if err != nil && err != sql.ErrNoRows {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao consultar saldo do personagem"})
		return
	}

	nextBal := currentBal + req.Amount
	if nextBal < 0 {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "personagem não possui saldo suficiente para remover esse valor"})
		return
	}

	if req.Amount > 0 && (distributed+req.Amount) > totalSupply {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{
			"error": fmt.Sprintf("valor excede o teto máximo da moeda (disponível: %d)", totalSupply-distributed),
		})
		return
	}

	if err == sql.ErrNoRows {
		wbID, _ := genID("wlt")
		_, err = tx.Exec(`
			INSERT INTO argo_wallet_balances (id, character_id, currency_id, balance)
			VALUES (?, ?, ?, ?)
		`, wbID, req.CharacterID, currencyID, nextBal)
	} else {
		_, err = tx.Exec(`
			UPDATE argo_wallet_balances
			SET balance = ?, updated_at = CURRENT_TIMESTAMP
			WHERE character_id = ? AND currency_id = ?
		`, nextBal, req.CharacterID, currencyID)
	}
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao atualizar saldo"})
		return
	}

	if err := tx.Commit(); err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao confirmar transação"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{"character_id": req.CharacterID, "currency_id": currencyID, "balance": nextBal})
}

func (h *Handler) CreateShop(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok || !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	var req CreateShopRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	expID := strings.TrimSpace(req.ExpeditionID)
	name := strings.TrimSpace(req.Name)
	if expID == "" || name == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "expedição e nome da loja são obrigatórios"})
		return
	}

	id, err := genID("shp")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao gerar id"})
		return
	}

	_, err = h.db.Exec(`
		INSERT INTO argo_shops (id, expedition_id, name, description, is_open, created_by)
		VALUES (?, ?, ?, ?, 1, ?)
	`, id, expID, name, strings.TrimSpace(req.Description), profileID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao criar loja"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]string{"id": id, "name": name})
}

func (h *Handler) AddShopItem(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok || !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	shopID := strings.TrimSpace(r.PathValue("id"))
	if shopID == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "id da loja é obrigatório"})
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 15<<20)
	if err := r.ParseMultipartForm(15 << 20); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "dados inválidos ou arquivo acima de 15 MB"})
		return
	}

	var expID string
	if err := h.db.QueryRow(`SELECT expedition_id FROM argo_shops WHERE id = ?`, shopID).Scan(&expID); err == sql.ErrNoRows {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "loja não encontrada"})
		return
	} else if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao buscar loja"})
		return
	}

	name := strings.TrimSpace(r.FormValue("name"))
	physicalDesc := strings.TrimSpace(r.FormValue("physical_desc"))
	gameDesc := strings.TrimSpace(r.FormValue("game_desc"))
	priceCurrencyID := strings.TrimSpace(r.FormValue("price_currency_id"))
	quantity, err := strconv.ParseInt(strings.TrimSpace(r.FormValue("quantity")), 10, 64)
	if err != nil || quantity < 1 {
		quantity = 1
	}
	priceAmount, err := strconv.ParseInt(strings.TrimSpace(r.FormValue("price_amount")), 10, 64)
	if err != nil || priceAmount < 0 {
		priceAmount = 0
	}

	if name == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "nome do item é obrigatório"})
		return
	}

	var priceCurrVal any
	if priceCurrencyID != "" {
		priceCurrVal = priceCurrencyID
	}

	itemID, err := genID("itm")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao gerar id"})
		return
	}

	var storageKey, mimeType string
	var imgSize int64

	file, header, fileErr := r.FormFile("image")
	if fileErr == nil && header != nil {
		defer file.Close()
		ext := strings.ToLower(filepath.Ext(header.Filename))
		switch ext {
		case ".png", ".jpg", ".jpeg", ".webp", ".gif":
			mimeType = header.Header.Get("Content-Type")
			if mimeType == "" {
				mimeType = "image/" + strings.TrimPrefix(ext, ".")
				if ext == ".jpg" {
					mimeType = "image/jpeg"
				}
			}
			storageKey = fmt.Sprintf("argo/items/%s%s", itemID, ext)
			written, saveErr := h.storage.Save(storageKey, file)
			if saveErr != nil {
				httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao salvar foto do item"})
				return
			}
			imgSize = written
		default:
			httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "formato de foto não suportado (use PNG, JPG, WEBP ou GIF)"})
			return
		}
	}

	_, err = h.db.Exec(`
		INSERT INTO argo_items (
			id, expedition_id, shop_id, owner_character_id,
			name, physical_desc, game_desc, quantity,
			storage_key, image_mime, image_size,
			price_currency_id, price_amount, created_by
		) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, itemID, expID, shopID, name, physicalDesc, gameDesc, quantity, storageKey, mimeType, imgSize, priceCurrVal, priceAmount, profileID)
	if err != nil {
		if storageKey != "" {
			_ = h.storage.Delete(storageKey)
		}
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao cadastrar item na loja"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]any{"id": itemID, "name": name, "quantity": quantity})
}

func (h *Handler) BuyShopItem(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok {
		return
	}

	itemID := strings.TrimSpace(r.PathValue("id"))
	var req BuyShopItemRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	charID := strings.TrimSpace(req.CharacterID)
	qty := req.Quantity
	if qty < 1 {
		qty = 1
	}
	if itemID == "" || charID == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "item e personagem são obrigatórios"})
		return
	}

	// Confirma que o personagem pertence ao perfil (ou que é Mestre)
	var ownerProfile string
	if err := h.db.QueryRow(`SELECT profile_id FROM argo_characters WHERE id = ?`, charID).Scan(&ownerProfile); err != nil {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "personagem não encontrado"})
		return
	}
	if ownerProfile != profileID && !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	tx, err := h.db.Begin()
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao iniciar transação"})
		return
	}
	defer tx.Rollback()

	var expID, name, phys, game, storageKey, mime string
	var shopQty, imgSize int64
	var shopID, priceCurrID sql.NullString
	var priceAmount int64

	err = tx.QueryRow(`
		SELECT
			expedition_id, shop_id, name, physical_desc, game_desc, quantity,
			storage_key, image_mime, image_size, price_currency_id, price_amount
		FROM argo_items
		WHERE id = ?
	`, itemID).Scan(
		&expID, &shopID, &name, &phys, &game, &shopQty,
		&storageKey, &mime, &imgSize, &priceCurrID, &priceAmount,
	)
	if err == sql.ErrNoRows {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "item não encontrado"})
		return
	}
	if err != nil || !shopID.Valid || shopQty < qty {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "item indisponível ou quantidade insuficiente na loja"})
		return
	}

	totalCost := priceAmount * qty
	if priceCurrID.Valid && totalCost > 0 {
		var bal int64
		err := tx.QueryRow(`
			SELECT balance FROM argo_wallet_balances WHERE character_id = ? AND currency_id = ?
		`, charID, priceCurrID.String).Scan(&bal)
		if err == sql.ErrNoRows || bal < totalCost {
			httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "monetário insuficiente para comprar este item"})
			return
		}
		if _, err := tx.Exec(`
			UPDATE argo_wallet_balances
			SET balance = balance - ?, updated_at = CURRENT_TIMESTAMP
			WHERE character_id = ? AND currency_id = ?
		`, totalCost, charID, priceCurrID.String); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao debitar monetário"})
			return
		}
	}

	// Escassez: reduz quantidade na loja (ou remove da loja se zerar)
	remainingShopQty := shopQty - qty
	if remainingShopQty == 0 {
		if _, err := tx.Exec(`DELETE FROM argo_items WHERE id = ?`, itemID); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao atualizar estoque da loja"})
			return
		}
	} else {
		if _, err := tx.Exec(`
			UPDATE argo_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
		`, remainingShopQty, itemID); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao reduzir estoque da loja"})
			return
		}
	}

	// Adiciona ou acumula no inventário do personagem comprador
	var existingInvID string
	var existingInvQty int64
	err = tx.QueryRow(`
		SELECT id, quantity FROM argo_items
		WHERE expedition_id = ? AND owner_character_id = ? AND shop_id IS NULL AND name = ?
	`, expID, charID, name).Scan(&existingInvID, &existingInvQty)

	if err == sql.ErrNoRows {
		newInvID, _ := genID("itm")
		if _, err := tx.Exec(`
			INSERT INTO argo_items (
				id, expedition_id, shop_id, owner_character_id,
				name, physical_desc, game_desc, quantity,
				storage_key, image_mime, image_size, created_by
			) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		`, newInvID, expID, charID, name, phys, game, qty, storageKey, mime, imgSize, profileID); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao adicionar item ao inventário"})
			return
		}
	} else if err == nil {
		if _, err := tx.Exec(`
			UPDATE argo_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
		`, existingInvQty+qty, existingInvID); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao acumular item no inventário"})
			return
		}
	}

	if err := tx.Commit(); err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao concluir compra"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{"bought": true, "item_name": name, "quantity": qty})
}

func (h *Handler) CreateTrade(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok {
		return
	}

	var req CreateTradeRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	expID := strings.TrimSpace(req.ExpeditionID)
	fromID := strings.TrimSpace(req.FromCharacterID)
	toID := strings.TrimSpace(req.ToCharacterID)
	symNote := strings.TrimSpace(req.SymbolicNote)

	if expID == "" || fromID == "" || toID == "" || fromID == toID {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "expedição, personagem de origem e destino válidos são obrigatórios"})
		return
	}

	var fromOwner string
	if err := h.db.QueryRow(`SELECT profile_id FROM argo_characters WHERE id = ?`, fromID).Scan(&fromOwner); err != nil {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "personagem de origem não encontrado"})
		return
	}
	if fromOwner != profileID && !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	hasItem := req.OfferedItemID != nil && strings.TrimSpace(*req.OfferedItemID) != "" && req.OfferedQuantity > 0
	hasCurrency := req.CurrencyID != nil && strings.TrimSpace(*req.CurrencyID) != "" && req.CurrencyAmount > 0
	hasSymbolic := symNote != ""

	if !hasItem && !hasCurrency && !hasSymbolic {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{
			"error": "informe ao menos um item, monetário ou valor simbólico (ex.: perdeu a aposta)",
		})
		return
	}

	var offeredItemVal any
	var offeredQty int64
	if hasItem {
		itID := strings.TrimSpace(*req.OfferedItemID)
		var ownerChar sql.NullString
		var availQty int64
		if err := h.db.QueryRow(`SELECT owner_character_id, quantity FROM argo_items WHERE id = ?`, itID).Scan(&ownerChar, &availQty); err != nil || !ownerChar.Valid || ownerChar.String != fromID || availQty < req.OfferedQuantity {
			httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "item indisponível ou quantidade maior que o inventário"})
			return
		}
		offeredItemVal = itID
		offeredQty = req.OfferedQuantity
	}

	var currVal any
	var currAmt int64
	if hasCurrency {
		cID := strings.TrimSpace(*req.CurrencyID)
		var bal int64
		if err := h.db.QueryRow(`SELECT balance FROM argo_wallet_balances WHERE character_id = ? AND currency_id = ?`, fromID, cID).Scan(&bal); err != nil || bal < req.CurrencyAmount {
			httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "saldo insuficiente no monetário selecionado"})
			return
		}
		currVal = cID
		currAmt = req.CurrencyAmount
	}

	tradeID, err := genID("trd")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao gerar id"})
		return
	}

	_, err = h.db.Exec(`
		INSERT INTO argo_trades (
			id, expedition_id, from_character_id, to_character_id,
			offered_item_id, offered_quantity, currency_id, currency_amount,
			symbolic_note, status
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
	`, tradeID, expID, fromID, toID, offeredItemVal, offeredQty, currVal, currAmt, symNote)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao registrar troca"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]string{"id": tradeID, "status": "pending"})
}

func (h *Handler) RespondTrade(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok {
		return
	}

	tradeID := strings.TrimSpace(r.PathValue("id"))
	var req RespondTradeRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	tx, err := h.db.Begin()
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao iniciar transação"})
		return
	}
	defer tx.Rollback()

	var expID, fromID, toID, status string
	var offeredItemID, currID sql.NullString
	var offeredQty, currAmt int64
	err = tx.QueryRow(`
		SELECT expedition_id, from_character_id, to_character_id, offered_item_id, offered_quantity, currency_id, currency_amount, status
		FROM argo_trades WHERE id = ?
	`, tradeID).Scan(&expID, &fromID, &toID, &offeredItemID, &offeredQty, &currID, &currAmt, &status)
	if err == sql.ErrNoRows {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "troca não encontrada"})
		return
	}
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao consultar troca"})
		return
	}
	if status != "pending" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "troca já foi respondida"})
		return
	}

	var toOwner string
	_ = tx.QueryRow(`SELECT profile_id FROM argo_characters WHERE id = ?`, toID).Scan(&toOwner)
	if toOwner != profileID && !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	if req.Action == "reject" {
		if _, err := tx.Exec(`UPDATE argo_trades SET status = 'rejected', resolved_at = CURRENT_TIMESTAMP WHERE id = ?`, tradeID); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao recusar troca"})
			return
		}
		_ = tx.Commit()
		httpx.WriteJSON(w, http.StatusOK, map[string]string{"id": tradeID, "status": "rejected"})
		return
	}

	if req.Action != "accept" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "ação deve ser 'accept' ou 'reject'"})
		return
	}

	// Efetiva transferência de item oferecido
	if offeredItemID.Valid && offeredQty > 0 {
		var name, phys, game, storageKey, mime string
		var imgSize, curQty int64
		if err := tx.QueryRow(`
			SELECT name, physical_desc, game_desc, quantity, storage_key, image_mime, image_size
			FROM argo_items WHERE id = ? AND owner_character_id = ?
		`, offeredItemID.String, fromID).Scan(&name, &phys, &game, &curQty, &storageKey, &mime, &imgSize); err != nil || curQty < offeredQty {
			httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "item oferecido não está mais disponível no inventário de origem"})
			return
		}

		if curQty == offeredQty {
			if _, err := tx.Exec(`DELETE FROM argo_items WHERE id = ?`, offeredItemID.String); err != nil {
				httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao mover item"})
				return
			}
		} else {
			if _, err := tx.Exec(`UPDATE argo_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, curQty-offeredQty, offeredItemID.String); err != nil {
				httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao atualizar quantidade do item"})
				return
			}
		}

		var destID string
		var destQty int64
		if err := tx.QueryRow(`
			SELECT id, quantity FROM argo_items WHERE expedition_id = ? AND owner_character_id = ? AND shop_id IS NULL AND name = ?
		`, expID, toID, name).Scan(&destID, &destQty); err == sql.ErrNoRows {
			newID, _ := genID("itm")
			if _, err := tx.Exec(`
				INSERT INTO argo_items (
					id, expedition_id, shop_id, owner_character_id,
					name, physical_desc, game_desc, quantity,
					storage_key, image_mime, image_size, created_by
				) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			`, newID, expID, toID, name, phys, game, offeredQty, storageKey, mime, imgSize, profileID); err != nil {
				httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao entregar item ao destino"})
				return
			}
		} else if err == nil {
			if _, err := tx.Exec(`UPDATE argo_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, destQty+offeredQty, destID); err != nil {
				httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao acumular item no destino"})
				return
			}
		}
	}

	// Efetiva transferência de monetário
	if currID.Valid && currAmt > 0 {
		var fromBal int64
		if err := tx.QueryRow(`SELECT balance FROM argo_wallet_balances WHERE character_id = ? AND currency_id = ?`, fromID, currID.String).Scan(&fromBal); err != nil || fromBal < currAmt {
			httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "saldo insuficiente na origem para concluir troca"})
			return
		}
		if _, err := tx.Exec(`UPDATE argo_wallet_balances SET balance = balance - ?, updated_at = CURRENT_TIMESTAMP WHERE character_id = ? AND currency_id = ?`, currAmt, fromID, currID.String); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao debitar saldo da origem"})
			return
		}

		var toBal int64
		if err := tx.QueryRow(`SELECT balance FROM argo_wallet_balances WHERE character_id = ? AND currency_id = ?`, toID, currID.String).Scan(&toBal); err == sql.ErrNoRows {
			wID, _ := genID("wlt")
			if _, err := tx.Exec(`INSERT INTO argo_wallet_balances (id, character_id, currency_id, balance) VALUES (?, ?, ?, ?)`, wID, toID, currID.String, currAmt); err != nil {
				httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao creditar destino"})
				return
			}
		} else if err == nil {
			if _, err := tx.Exec(`UPDATE argo_wallet_balances SET balance = ?, updated_at = CURRENT_TIMESTAMP WHERE character_id = ? AND currency_id = ?`, toBal+currAmt, toID, currID.String); err != nil {
				httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao atualizar saldo do destino"})
				return
			}
		}
	}

	if _, err := tx.Exec(`UPDATE argo_trades SET status = 'accepted', resolved_at = CURRENT_TIMESTAMP WHERE id = ?`, tradeID); err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao finalizar troca"})
		return
	}

	if err := tx.Commit(); err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao confirmar troca"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]string{"id": tradeID, "status": "accepted"})
}

func (h *Handler) MasterGrantItem(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok || !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	var req MasterGrantItemRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}
	qty := req.Quantity
	if qty < 1 {
		qty = 1
	}
	if strings.TrimSpace(req.ExpeditionID) == "" || strings.TrimSpace(req.CharacterID) == "" || strings.TrimSpace(req.Name) == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "expedição, personagem e nome do item são obrigatórios"})
		return
	}

	id, err := genID("itm")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao gerar id"})
		return
	}

	_, err = h.db.Exec(`
		INSERT INTO argo_items (
			id, expedition_id, shop_id, owner_character_id,
			name, physical_desc, game_desc, quantity, created_by
		) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?)
	`, id, req.ExpeditionID, req.CharacterID, strings.TrimSpace(req.Name), strings.TrimSpace(req.PhysicalDesc), strings.TrimSpace(req.GameDesc), qty, profileID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao adicionar item ao personagem"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]any{"id": id, "name": req.Name, "quantity": qty})
}

func (h *Handler) MasterRevokeItem(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok || !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	var req MasterRevokeItemRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}
	if strings.TrimSpace(req.ItemID) == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "item_id é obrigatório"})
		return
	}

	var curQty int64
	if err := h.db.QueryRow(`SELECT quantity FROM argo_items WHERE id = ?`, req.ItemID).Scan(&curQty); err != nil {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "item não encontrado"})
		return
	}

	removeQty := req.Quantity
	if removeQty <= 0 || removeQty >= curQty {
		if _, err := h.db.Exec(`DELETE FROM argo_items WHERE id = ?`, req.ItemID); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao remover item"})
			return
		}
	} else {
		if _, err := h.db.Exec(`UPDATE argo_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, curQty-removeQty, req.ItemID); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao reduzir quantidade do item"})
			return
		}
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]string{"updated": req.ItemID})
}

func (h *Handler) MasterTransferItem(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok || !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	var req MasterTransferItemRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}
	if strings.TrimSpace(req.ItemID) == "" || strings.TrimSpace(req.TargetCharacterID) == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "item_id e target_character_id são obrigatórios"})
		return
	}

	tx, err := h.db.Begin()
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao iniciar transação"})
		return
	}
	defer tx.Rollback()

	var expID, name, phys, game, storageKey, mime string
	var imgSize, curQty int64
	if err := tx.QueryRow(`
		SELECT expedition_id, name, physical_desc, game_desc, quantity, storage_key, image_mime, image_size
		FROM argo_items WHERE id = ?
	`, req.ItemID).Scan(&expID, &name, &phys, &game, &curQty, &storageKey, &mime, &imgSize); err != nil {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "item não encontrado"})
		return
	}

	qty := req.Quantity
	if qty <= 0 || qty > curQty {
		qty = curQty
	}

	if qty == curQty {
		if _, err := tx.Exec(`DELETE FROM argo_items WHERE id = ?`, req.ItemID); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao transferir item"})
			return
		}
	} else {
		if _, err := tx.Exec(`UPDATE argo_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, curQty-qty, req.ItemID); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao atualizar item de origem"})
			return
		}
	}

	var destID string
	var destQty int64
	if err := tx.QueryRow(`
		SELECT id, quantity FROM argo_items WHERE expedition_id = ? AND owner_character_id = ? AND shop_id IS NULL AND name = ?
	`, expID, req.TargetCharacterID, name).Scan(&destID, &destQty); err == sql.ErrNoRows {
		newID, _ := genID("itm")
		if _, err := tx.Exec(`
			INSERT INTO argo_items (
				id, expedition_id, shop_id, owner_character_id,
				name, physical_desc, game_desc, quantity,
				storage_key, image_mime, image_size, created_by
			) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		`, newID, expID, req.TargetCharacterID, name, phys, game, qty, storageKey, mime, imgSize, profileID); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao inserir item no destino"})
			return
		}
	} else if err == nil {
		if _, err := tx.Exec(`UPDATE argo_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, destQty+qty, destID); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao somar item no destino"})
			return
		}
	}

	if err := tx.Commit(); err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao confirmar transferência"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]string{"transferred": req.ItemID})
}

func (h *Handler) CreateNote(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok {
		return
	}

	var req CreateNoteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	charID := strings.TrimSpace(req.CharacterID)
	title := strings.TrimSpace(req.Title)
	if charID == "" || title == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "personagem e título da anotação são obrigatórios"})
		return
	}

	var owner string
	if err := h.db.QueryRow(`SELECT profile_id FROM argo_characters WHERE id = ?`, charID).Scan(&owner); err != nil {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "personagem não encontrado"})
		return
	}
	if owner != profileID && !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	var itemVal any
	if req.ItemID != nil && strings.TrimSpace(*req.ItemID) != "" {
		itemVal = strings.TrimSpace(*req.ItemID)
	}

	id, err := genID("not")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao gerar id"})
		return
	}

	_, err = h.db.Exec(`
		INSERT INTO argo_player_notes (id, character_id, item_id, title, content)
		VALUES (?, ?, ?, ?, ?)
	`, id, charID, itemVal, title, strings.TrimSpace(req.Content))
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao salvar anotação"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]string{"id": id, "title": title})
}

func (h *Handler) DeleteNote(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.authProfile(w, r)
	if !ok {
		return
	}

	noteID := strings.TrimSpace(r.PathValue("id"))
	var owner string
	err := h.db.QueryRow(`
		SELECT c.profile_id
		FROM argo_player_notes n
		INNER JOIN argo_characters c ON c.id = n.character_id
		WHERE n.id = ?
	`, noteID).Scan(&owner)
	if err == sql.ErrNoRows {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "anotação não encontrada"})
		return
	}
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao buscar anotação"})
		return
	}
	if owner != profileID && !h.requirePerm(w, profileID, "argo.manage_items") {
		return
	}

	if _, err := h.db.Exec(`DELETE FROM argo_player_notes WHERE id = ?`, noteID); err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao excluir anotação"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]string{"deleted": noteID})
}

func (h *Handler) ServeItemImage(w http.ResponseWriter, r *http.Request) {
	itemID := strings.TrimSpace(r.PathValue("id"))
	var storageKey, mime string
	err := h.db.QueryRow(`SELECT storage_key, image_mime FROM argo_items WHERE id = ?`, itemID).Scan(&storageKey, &mime)
	if err == sql.ErrNoRows || strings.TrimSpace(storageKey) == "" {
		http.NotFound(w, r)
		return
	}
	if err != nil {
		http.Error(w, "erro ao consultar imagem", http.StatusInternalServerError)
		return
	}

	file, err := h.storage.Open(storageKey)
	if err != nil {
		http.Error(w, "falha ao abrir imagem", http.StatusInternalServerError)
		return
	}
	defer file.Close()

	if mime != "" {
		w.Header().Set("Content-Type", mime)
	}
	_, _ = io.Copy(w, file)
}
