package homelinbrewer

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"path/filepath"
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

func (h *Handler) ensureProfileAndPerm(w http.ResponseWriter, r *http.Request, permKey string) (string, bool) {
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

	if permKey != "" {
		ok, err := h.perm.HasPermission(profileID, permKey)
		if err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao validar permissão"})
			return "", false
		}
		if !ok {
			httpx.WriteJSON(w, http.StatusForbidden, map[string]string{"error": "permissão negada: " + permKey})
			return "", false
		}
	}

	return profileID, true
}

func (h *Handler) GetTree(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.ensureProfileAndPerm(w, r, ""); !ok {
		return
	}

	folderID := strings.TrimSpace(r.URL.Query().Get("folder_id"))

	// Busca todas as pastas para montagem de árvore, breadcrumbs e subpastas
	folderRows, err := h.db.Query(`
		SELECT id, parent_id, name, description, created_by, created_at
		FROM hb_folders
		ORDER BY name ASC
	`)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar pastas"})
		return
	}
	defer folderRows.Close()

	allFolders := make([]Folder, 0)
	for folderRows.Next() {
		var f Folder
		var parent sql.NullString
		if err := folderRows.Scan(&f.ID, &parent, &f.Name, &f.Description, &f.CreatedBy, &f.CreatedAt); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler pasta"})
			return
		}
		if parent.Valid {
			v := parent.String
			f.ParentID = &v
		}
		allFolders = append(allFolders, f)
	}

	// Filtra subpastas da pasta atual (ou pastas raiz quando folderID vazio)
	subfolders := make([]Folder, 0)
	for _, f := range allFolders {
		if folderID == "" {
			if f.ParentID == nil {
				subfolders = append(subfolders, f)
			}
		} else {
			if f.ParentID != nil && *f.ParentID == folderID {
				subfolders = append(subfolders, f)
			}
		}
	}

	// Busca entradas (regras, PDFs e imagens) da pasta selecionada
	entries := make([]Entry, 0)
	if folderID != "" {
		entryRows, err := h.db.Query(`
			SELECT
				id, folder_id, entry_type, title, status, template_id,
				trigger_text, variables_text, resolution_text, consequence_text,
				extra_fields_json, storage_key, original_filename, mime_type, file_size,
				created_by, created_at, updated_at
			FROM hb_entries
			WHERE folder_id = ?
			ORDER BY created_at DESC, title ASC
		`, folderID)
		if err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar itens da pasta"})
			return
		}
		defer entryRows.Close()

		for entryRows.Next() {
			var e Entry
			var tplID sql.NullString
			if err := entryRows.Scan(
				&e.ID, &e.FolderID, &e.EntryType, &e.Title, &e.Status, &tplID,
				&e.TriggerText, &e.VariablesText, &e.ResolutionText, &e.ConsequenceText,
				&e.ExtraFieldsJSON, &e.StorageKey, &e.OriginalFilename, &e.MimeType, &e.FileSize,
				&e.CreatedBy, &e.CreatedAt, &e.UpdatedAt,
			); err != nil {
				httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler item da pasta"})
				return
			}
			if tplID.Valid {
				v := tplID.String
				e.TemplateID = &v
			}
			entries = append(entries, e)
		}
	}

	// Busca modelos de regras disponíveis
	tplRows, err := h.db.Query(`
		SELECT id, slug, name, description, fields_json
		FROM hb_rule_templates
		ORDER BY name ASC
	`)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar modelos de regra"})
		return
	}
	defer tplRows.Close()

	templates := make([]RuleTemplate, 0)
	for tplRows.Next() {
		var t RuleTemplate
		if err := tplRows.Scan(&t.ID, &t.Slug, &t.Name, &t.Description, &t.FieldsJSON); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler modelo de regra"})
			return
		}
		templates = append(templates, t)
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{
		"current_folder_id": folderID,
		"all_folders":       allFolders,
		"subfolders":        subfolders,
		"entries":           entries,
		"templates":         templates,
	})
}

func (h *Handler) CreateFolder(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.ensureProfileAndPerm(w, r, "homelinbrewer.publish")
	if !ok {
		return
	}

	var req CreateFolderRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	name := strings.TrimSpace(req.Name)
	if name == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "nome da pasta é obrigatório"})
		return
	}

	var parentVal any
	if req.ParentID != nil && strings.TrimSpace(*req.ParentID) != "" {
		pID := strings.TrimSpace(*req.ParentID)
		var exists int
		if err := h.db.QueryRow(`SELECT COUNT(1) FROM hb_folders WHERE id = ?`, pID).Scan(&exists); err != nil || exists == 0 {
			httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "pasta pai não encontrada"})
			return
		}
		parentVal = pID
	}

	id, err := genID("fld")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao gerar id"})
		return
	}

	_, err = h.db.Exec(`
		INSERT INTO hb_folders (id, parent_id, name, description, created_by)
		VALUES (?, ?, ?, ?, ?)
	`, id, parentVal, name, strings.TrimSpace(req.Description), profileID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao criar pasta"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]any{
		"id":          id,
		"parent_id":   parentVal,
		"name":        name,
		"description": strings.TrimSpace(req.Description),
	})
}

func (h *Handler) DeleteFolder(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.ensureProfileAndPerm(w, r, "files.delete"); !ok {
		return
	}

	folderID := strings.TrimSpace(r.PathValue("id"))
	if folderID == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "id da pasta é obrigatório"})
		return
	}

	// Coleta chaves de arquivos dentro da pasta para limpar do storage local
	rows, err := h.db.Query(`
		WITH RECURSIVE tree(id) AS (
			SELECT id FROM hb_folders WHERE id = ?
			UNION ALL
			SELECT f.id FROM hb_folders f INNER JOIN tree t ON f.parent_id = t.id
		)
		SELECT storage_key FROM hb_entries WHERE folder_id IN (SELECT id FROM tree) AND storage_key != ''
	`, folderID)
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var key string
			if err := rows.Scan(&key); err == nil && key != "" {
				_ = h.storage.Delete(key)
			}
		}
	}

	res, err := h.db.Exec(`DELETE FROM hb_folders WHERE id = ?`, folderID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao excluir pasta"})
		return
	}
	aff, _ := res.RowsAffected()
	if aff == 0 {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "pasta não encontrada"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]string{"deleted": folderID})
}

func (h *Handler) CreateRuleEntry(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.ensureProfileAndPerm(w, r, "homelinbrewer.publish")
	if !ok {
		return
	}

	var req CreateRuleEntryRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	folderID := strings.TrimSpace(req.FolderID)
	title := strings.TrimSpace(req.Title)
	if folderID == "" || title == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "pasta e título da regra são obrigatórios"})
		return
	}

	var exists int
	if err := h.db.QueryRow(`SELECT COUNT(1) FROM hb_folders WHERE id = ?`, folderID).Scan(&exists); err != nil || exists == 0 {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "pasta não encontrada"})
		return
	}

	var tplVal any
	if req.TemplateID != nil && strings.TrimSpace(*req.TemplateID) != "" {
		tplVal = strings.TrimSpace(*req.TemplateID)
	}

	extraBytes, err := json.Marshal(req.ExtraFields)
	if err != nil || len(extraBytes) == 0 {
		extraBytes = []byte("{}")
	}

	id, err := genID("ent")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao gerar id"})
		return
	}

	_, err = h.db.Exec(`
		INSERT INTO hb_entries (
			id, folder_id, entry_type, title, status, template_id,
			trigger_text, variables_text, resolution_text, consequence_text,
			extra_fields_json, created_by
		) VALUES (?, ?, 'rule', ?, 'pending', ?, ?, ?, ?, ?, ?, ?)
	`,
		id,
		folderID,
		title,
		tplVal,
		strings.TrimSpace(req.TriggerText),
		strings.TrimSpace(req.VariablesText),
		strings.TrimSpace(req.ResolutionText),
		strings.TrimSpace(req.ConsequenceText),
		string(extraBytes),
		profileID,
	)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao salvar regra"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]any{
		"id":         id,
		"folder_id":  folderID,
		"entry_type": "rule",
		"title":      title,
		"status":     "pending",
	})
}

func (h *Handler) UploadFileEntry(w http.ResponseWriter, r *http.Request) {
	profileID, ok := h.ensureProfileAndPerm(w, r, "files.upload")
	if !ok {
		return
	}

	// Limite de 25 MB no upload multipart
	r.Body = http.MaxBytesReader(w, r.Body, 25<<20)
	if err := r.ParseMultipartForm(25 << 20); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "arquivo inválido ou acima de 25 MB"})
		return
	}

	folderID := strings.TrimSpace(r.FormValue("folder_id"))
	title := strings.TrimSpace(r.FormValue("title"))
	if folderID == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "folder_id é obrigatório"})
		return
	}

	var exists int
	if err := h.db.QueryRow(`SELECT COUNT(1) FROM hb_folders WHERE id = ?`, folderID).Scan(&exists); err != nil || exists == 0 {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "pasta não encontrada"})
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "campo de arquivo 'file' é obrigatório"})
		return
	}
	defer file.Close()

	ext := strings.ToLower(filepath.Ext(header.Filename))
	mimeType := header.Header.Get("Content-Type")

	var entryType string
	switch ext {
	case ".pdf":
		entryType = "pdf"
		if mimeType == "" {
			mimeType = "application/pdf"
		}
	case ".png", ".jpg", ".jpeg", ".webp", ".gif":
		entryType = "image"
		if mimeType == "" {
			mimeType = "image/" + strings.TrimPrefix(ext, ".")
			if ext == ".jpg" {
				mimeType = "image/jpeg"
			}
		}
	default:
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{
			"error": "tipo de arquivo não suportado no HomelinBrewer (use PDF ou imagem PNG/JPG/WEBP/GIF)",
		})
		return
	}

	if title == "" {
		title = strings.TrimSuffix(header.Filename, ext)
	}

	id, err := genID("ent")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao gerar id"})
		return
	}

	storageKey := fmt.Sprintf("homelinbrewer/%s/%s%s", folderID, id, ext)
	written, err := h.storage.Save(storageKey, file)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao salvar arquivo no storage"})
		return
	}

	_, err = h.db.Exec(`
		INSERT INTO hb_entries (
			id, folder_id, entry_type, title, status,
			storage_key, original_filename, mime_type, file_size, created_by
		) VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)
	`, id, folderID, entryType, title, storageKey, header.Filename, mimeType, written, profileID)
	if err != nil {
		_ = h.storage.Delete(storageKey)
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao registrar arquivo no banco"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]any{
		"id":                id,
		"folder_id":         folderID,
		"entry_type":        entryType,
		"title":             title,
		"status":            "pending",
		"original_filename": header.Filename,
		"file_size":         written,
	})
}

func (h *Handler) UpdateEntryStatus(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.ensureProfileAndPerm(w, r, "homelinbrewer.validate"); !ok {
		return
	}

	entryID := strings.TrimSpace(r.PathValue("id"))
	var req UpdateEntryStatusRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	status := strings.TrimSpace(req.Status)
	if status != "pending" && status != "approved" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "status deve ser 'pending' ou 'approved'"})
		return
	}

	res, err := h.db.Exec(`
		UPDATE hb_entries
		SET status = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`, status, entryID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao atualizar status"})
		return
	}
	aff, _ := res.RowsAffected()
	if aff == 0 {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "item não encontrado"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]string{"id": entryID, "status": status})
}

func (h *Handler) DeleteEntry(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.ensureProfileAndPerm(w, r, "files.delete"); !ok {
		return
	}

	entryID := strings.TrimSpace(r.PathValue("id"))
	var storageKey string
	err := h.db.QueryRow(`SELECT storage_key FROM hb_entries WHERE id = ?`, entryID).Scan(&storageKey)
	if err == sql.ErrNoRows {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "item não encontrado"})
		return
	}
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao consultar item"})
		return
	}

	if _, err := h.db.Exec(`DELETE FROM hb_entries WHERE id = ?`, entryID); err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao excluir item"})
		return
	}

	if storageKey != "" {
		_ = h.storage.Delete(storageKey)
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]string{"deleted": entryID})
}

func (h *Handler) ServeRawFile(w http.ResponseWriter, r *http.Request) {
	entryID := strings.TrimSpace(r.PathValue("id"))
	var entryType, storageKey, originalFilename, mimeType string
	err := h.db.QueryRow(`
		SELECT entry_type, storage_key, original_filename, mime_type
		FROM hb_entries
		WHERE id = ?
	`, entryID).Scan(&entryType, &storageKey, &originalFilename, &mimeType)

	if err == sql.ErrNoRows {
		http.NotFound(w, r)
		return
	}
	if err != nil || storageKey == "" || (entryType != "pdf" && entryType != "image") {
		http.Error(w, "arquivo indisponível", http.StatusBadRequest)
		return
	}

	file, err := h.storage.Open(storageKey)
	if err != nil {
		http.Error(w, "falha ao abrir arquivo", http.StatusInternalServerError)
		return
	}
	defer file.Close()

	if mimeType != "" {
		w.Header().Set("Content-Type", mimeType)
	}
	w.Header().Set("Content-Disposition", fmt.Sprintf(`inline; filename="%s"`, originalFilename))
	_, _ = io.Copy(w, file)
}
