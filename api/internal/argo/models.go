package argo

type Expedition struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description"`
	Status      string `json:"status"`
	CreatedBy   string `json:"created_by"`
	CreatedAt   string `json:"created_at"`
}

type Character struct {
	ID           string `json:"id"`
	ExpeditionID string `json:"expedition_id"`
	ProfileID    string `json:"profile_id"`
	ProfileName  string `json:"profile_name"`
	Name         string `json:"name"`
	Notes        string `json:"notes"`
	IsActive     bool   `json:"is_active"`
	CreatedAt    string `json:"created_at"`
}

type Currency struct {
	ID              string `json:"id"`
	ExpeditionID    string `json:"expedition_id"`
	Code            string `json:"code"`
	Name            string `json:"name"`
	Symbol          string `json:"symbol"`
	TotalSupply     int64  `json:"total_supply"`
	Distributed     int64  `json:"distributed"`
	RemainingSupply int64  `json:"remaining_supply"`
	CreatedAt       string `json:"created_at"`
}

type WalletBalance struct {
	CurrencyID   string `json:"currency_id"`
	CurrencyCode string `json:"currency_code"`
	CurrencyName string `json:"currency_name"`
	Symbol       string `json:"symbol"`
	Balance      int64  `json:"balance"`
}

type Shop struct {
	ID           string `json:"id"`
	ExpeditionID string `json:"expedition_id"`
	Name         string `json:"name"`
	Description  string `json:"description"`
	IsOpen       bool   `json:"is_open"`
	CreatedAt    string `json:"created_at"`
}

type Item struct {
	ID                 string  `json:"id"`
	ExpeditionID       string  `json:"expedition_id"`
	ShopID             *string `json:"shop_id"`
	OwnerCharacterID   *string `json:"owner_character_id"`
	OwnerCharacterName string  `json:"owner_character_name"`
	Name               string  `json:"name"`
	PhysicalDesc       string  `json:"physical_desc"`
	GameDesc           string  `json:"game_desc"`
	Quantity           int64   `json:"quantity"`
	HasImage           bool    `json:"has_image"`
	ImageMime          string  `json:"image_mime"`
	PriceCurrencyID    *string `json:"price_currency_id"`
	PriceCurrencyCode  string  `json:"price_currency_code"`
	PriceSymbol        string  `json:"price_symbol"`
	PriceAmount        int64   `json:"price_amount"`
	CreatedAt          string  `json:"created_at"`
	UpdatedAt          string  `json:"updated_at"`
}

type Trade struct {
	ID                string  `json:"id"`
	ExpeditionID      string  `json:"expedition_id"`
	FromCharacterID   string  `json:"from_character_id"`
	FromCharacterName string  `json:"from_character_name"`
	ToCharacterID     string  `json:"to_character_id"`
	ToCharacterName   string  `json:"to_character_name"`
	OfferedItemID     *string `json:"offered_item_id"`
	OfferedItemName   string  `json:"offered_item_name"`
	OfferedQuantity   int64   `json:"offered_quantity"`
	CurrencyID        *string `json:"currency_id"`
	CurrencyCode      string  `json:"currency_code"`
	CurrencySymbol    string  `json:"currency_symbol"`
	CurrencyAmount    int64   `json:"currency_amount"`
	SymbolicNote      string  `json:"symbolic_note"`
	Status            string  `json:"status"`
	CreatedAt         string  `json:"created_at"`
	ResolvedAt        *string `json:"resolved_at"`
}

type PlayerNote struct {
	ID          string  `json:"id"`
	CharacterID string  `json:"character_id"`
	ItemID      *string `json:"item_id"`
	Title       string  `json:"title"`
	Content     string  `json:"content"`
	UpdatedAt   string  `json:"updated_at"`
}

type CreateExpeditionRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

type CreateCharacterRequest struct {
	ExpeditionID string `json:"expedition_id"`
	ProfileID    string `json:"profile_id"` // opcional: se vazio, usa o perfil atual
	Name         string `json:"name"`
	Notes        string `json:"notes"`
}

type CreateCurrencyRequest struct {
	ExpeditionID string `json:"expedition_id"`
	Code         string `json:"code"`
	Name         string `json:"name"`
	Symbol       string `json:"symbol"`
	TotalSupply  int64  `json:"total_supply"`
}

type DistributeCurrencyRequest struct {
	CharacterID string `json:"character_id"`
	Amount      int64  `json:"amount"` // positivo adiciona (respeitando teto), negativo remove do personagem
}

type CreateShopRequest struct {
	ExpeditionID string `json:"expedition_id"`
	Name         string `json:"name"`
	Description  string `json:"description"`
}

type BuyShopItemRequest struct {
	CharacterID string `json:"character_id"`
	Quantity    int64  `json:"quantity"`
}

type CreateTradeRequest struct {
	ExpeditionID    string  `json:"expedition_id"`
	FromCharacterID string  `json:"from_character_id"`
	ToCharacterID   string  `json:"to_character_id"`
	OfferedItemID   *string `json:"offered_item_id"`
	OfferedQuantity int64   `json:"offered_quantity"`
	CurrencyID      *string `json:"currency_id"`
	CurrencyAmount  int64   `json:"currency_amount"`
	SymbolicNote    string  `json:"symbolic_note"`
}

type RespondTradeRequest struct {
	Action string `json:"action"` // "accept" | "reject"
}

type MasterGrantItemRequest struct {
	ExpeditionID string `json:"expedition_id"`
	CharacterID  string `json:"character_id"`
	Name         string `json:"name"`
	PhysicalDesc string `json:"physical_desc"`
	GameDesc     string `json:"game_desc"`
	Quantity     int64  `json:"quantity"`
}

type MasterRevokeItemRequest struct {
	ItemID   string `json:"item_id"`
	Quantity int64  `json:"quantity"` // se >= quantidade atual, remove o item inteiro
}

type MasterTransferItemRequest struct {
	ItemID            string `json:"item_id"`
	TargetCharacterID string `json:"target_character_id"`
	Quantity          int64  `json:"quantity"`
}

type CreateNoteRequest struct {
	CharacterID string  `json:"character_id"`
	ItemID      *string `json:"item_id"`
	Title       string  `json:"title"`
	Content     string  `json:"content"`
}
