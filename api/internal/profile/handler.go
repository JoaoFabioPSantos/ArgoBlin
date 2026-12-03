package profile

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"strings"

	"argoblin/api/internal/httpx"
	"argoblin/api/internal/permissions"
)

type Handler struct {
	db   *sql.DB
	perm *permissions.Service
}

func NewHandler(db *sql.DB, perm *permissions.Service) *Handler {
	return &Handler{db: db, perm: perm}
}

type ProfileSummary struct {
	ID          string `json:"id"`
	DisplayName string `json:"display_name"`
	RoleSlug    string `json:"role_slug"`
}

type ProfileSessionResponse struct {
	ID          string   `json:"id"`
	DisplayName string   `json:"display_name"`
	RoleSlug    string   `json:"role_slug"`
	Permissions []string `json:"permissions"`
}

type CreateProfileRequest struct {
	DisplayName string `json:"display_name"`
	PIN         string `json:"pin"`
}

type LoginProfileRequest struct {
	ProfileID string `json:"profile_id"`
	PIN       string `json:"pin"`
}

func generateID() (string, error) {
	b := make([]byte, 8)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return "prof_" + hex.EncodeToString(b), nil
}

func isValidPIN(pin string) bool {
	if len(pin) != 4 {
		return false
	}
	for i := 0; i < len(pin); i++ {
		if pin[i] < '0' || pin[i] > '9' {
			return false
		}
	}
	return true
}

func (h *Handler) buildSessionResponse(id, displayName, roleSlug string) (ProfileSessionResponse, error) {
	perms, err := h.perm.EffectivePermissionsByProfile(id)
	if err != nil {
		return ProfileSessionResponse{}, err
	}
	return ProfileSessionResponse{
		ID:          id,
		DisplayName: displayName,
		RoleSlug:    roleSlug,
		Permissions: perms,
	}, nil
}

func (h *Handler) ListProfiles(w http.ResponseWriter, r *http.Request) {
	rows, err := h.db.Query(`SELECT id, display_name, role_slug FROM profiles ORDER BY display_name ASC`)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar perfis"})
		return
	}
	defer rows.Close()

	list := make([]ProfileSummary, 0)
	for rows.Next() {
		var item ProfileSummary
		if err := rows.Scan(&item.ID, &item.DisplayName, &item.RoleSlug); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler perfil"})
			return
		}
		list = append(list, item)
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{"profiles": list})
}

func (h *Handler) CreateProfile(w http.ResponseWriter, r *http.Request) {
	var req CreateProfileRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	name := strings.TrimSpace(req.DisplayName)
	pin := strings.TrimSpace(req.PIN)

	if name == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "nome é obrigatório"})
		return
	}
	if !isValidPIN(pin) {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "o PIN deve ter exatamente 4 dígitos numéricos"})
		return
	}

	// Busca o cargo marcado como default no sistema
	var defaultRole string
	err := h.db.QueryRow(`SELECT slug FROM roles WHERE is_default = 1 LIMIT 1`).Scan(&defaultRole)
	if err != nil {
		defaultRole = "player"
	}

	id, err := generateID()
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao gerar id"})
		return
	}

	_, err = h.db.Exec(`
		INSERT INTO profiles (id, display_name, pin, role_slug)
		VALUES (?, ?, ?, ?)
	`, id, name, pin, defaultRole)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao salvar perfil"})
		return
	}

	resp, err := h.buildSessionResponse(id, name, defaultRole)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao carregar permissões"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, resp)
}

func (h *Handler) LoginProfile(w http.ResponseWriter, r *http.Request) {
	var req LoginProfileRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	profileID := strings.TrimSpace(req.ProfileID)
	pin := strings.TrimSpace(req.PIN)

	if profileID == "" || !isValidPIN(pin) {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "perfil e PIN de 4 dígitos são obrigatórios"})
		return
	}

	var id, name, storedPIN, roleSlug string
	err := h.db.QueryRow(`
		SELECT id, display_name, pin, role_slug
		FROM profiles
		WHERE id = ?
	`, profileID).Scan(&id, &name, &storedPIN, &roleSlug)

	if err == sql.ErrNoRows {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "perfil não encontrado"})
		return
	}
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao consultar perfil"})
		return
	}

	if storedPIN != pin {
		httpx.WriteJSON(w, http.StatusUnauthorized, map[string]string{"error": "PIN incorreto"})
		return
	}

	resp, err := h.buildSessionResponse(id, name, roleSlug)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao carregar permissões"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, resp)
}

func (h *Handler) Me(w http.ResponseWriter, r *http.Request) {
	profileID := httpx.ProfileIDFromRequest(r)
	if profileID == "" {
		httpx.WriteJSON(w, http.StatusUnauthorized, map[string]string{"error": "header X-Profile-ID ausente"})
		return
	}

	var id, name, roleSlug string
	err := h.db.QueryRow(`
		SELECT id, display_name, role_slug
		FROM profiles
		WHERE id = ?
	`, profileID).Scan(&id, &name, &roleSlug)

	if err == sql.ErrNoRows {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "perfil não encontrado"})
		return
	}
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao buscar perfil"})
		return
	}

	resp, err := h.buildSessionResponse(id, name, roleSlug)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao carregar permissões"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, resp)
}
