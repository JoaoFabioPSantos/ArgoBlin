package permissions

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strings"

	"argoblin/api/internal/httpx"
)

type Handler struct {
	db   *sql.DB
	perm *Service
}

func NewHandler(db *sql.DB, perm *Service) *Handler {
	return &Handler{db: db, perm: perm}
}

type RoleItem struct {
	Slug      string `json:"slug"`
	Name      string `json:"name"`
	IsDefault bool   `json:"is_default"`
	IsSystem  bool   `json:"is_system"`
}

type PermissionItem struct {
	Key         string `json:"key"`
	Module      string `json:"module"`
	Description string `json:"description"`
}

type MatrixEntry struct {
	RoleSlug      string `json:"role_slug"`
	PermissionKey string `json:"permission_key"`
	Allowed       bool   `json:"allowed"`
}

type UpdateRolePermissionsRequest struct {
	Permissions map[string]bool `json:"permissions"`
}

type UpdateProfileRoleRequest struct {
	RoleSlug string `json:"role_slug"`
}

func (h *Handler) requireAdmin(w http.ResponseWriter, r *http.Request) bool {
	profileID := httpx.ProfileIDFromRequest(r)
	if profileID == "" {
		httpx.WriteJSON(w, http.StatusUnauthorized, map[string]string{"error": "perfil não identificado"})
		return false
	}
	ok, err := h.perm.HasPermission(profileID, "core.admin.roles")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao validar permissão"})
		return false
	}
	if !ok {
		httpx.WriteJSON(w, http.StatusForbidden, map[string]string{"error": "sem permissão para administrar cargos"})
		return false
	}
	return true
}

func (h *Handler) GetRolesMatrix(w http.ResponseWriter, r *http.Request) {
	if !h.requireAdmin(w, r) {
		return
	}

	roleRows, err := h.db.Query(`SELECT slug, name, is_default, is_system FROM roles ORDER BY is_system DESC, name ASC`)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar cargos"})
		return
	}
	defer roleRows.Close()

	roles := make([]RoleItem, 0)
	for roleRows.Next() {
		var item RoleItem
		var isDef, isSys int
		if err := roleRows.Scan(&item.Slug, &item.Name, &isDef, &isSys); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler cargo"})
			return
		}
		item.IsDefault = isDef == 1
		item.IsSystem = isSys == 1
		roles = append(roles, item)
	}

	permRows, err := h.db.Query(`SELECT key, module, description FROM permissions ORDER BY module ASC, key ASC`)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar permissões"})
		return
	}
	defer permRows.Close()

	perms := make([]PermissionItem, 0)
	for permRows.Next() {
		var item PermissionItem
		if err := permRows.Scan(&item.Key, &item.Module, &item.Description); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler permissão"})
			return
		}
		perms = append(perms, item)
	}

	matrixRows, err := h.db.Query(`SELECT role_slug, permission_key, allowed FROM role_permissions`)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao listar matriz"})
		return
	}
	defer matrixRows.Close()

	matrix := make([]MatrixEntry, 0)
	for matrixRows.Next() {
		var entry MatrixEntry
		var allowed int
		if err := matrixRows.Scan(&entry.RoleSlug, &entry.PermissionKey, &allowed); err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao ler vínculo"})
			return
		}
		entry.Allowed = allowed == 1
		matrix = append(matrix, entry)
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{
		"roles":       roles,
		"permissions": perms,
		"matrix":      matrix,
	})
}

func (h *Handler) UpdateRolePermissions(w http.ResponseWriter, r *http.Request) {
	if !h.requireAdmin(w, r) {
		return
	}

	roleSlug := strings.TrimSpace(r.PathValue("slug"))
	if roleSlug == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "slug do cargo é obrigatório"})
		return
	}

	var req UpdateRolePermissionsRequest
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

	for permKey, allowed := range req.Permissions {
		val := 0
		if allowed {
			val = 1
		}
		_, err := tx.Exec(`
			INSERT INTO role_permissions (role_slug, permission_key, allowed)
			VALUES (?, ?, ?)
			ON CONFLICT(role_slug, permission_key)
			DO UPDATE SET allowed = excluded.allowed
		`, roleSlug, permKey, val)
		if err != nil {
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao atualizar permissão " + permKey})
			return
		}
	}

	if err := tx.Commit(); err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao confirmar alterações"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{
		"role_slug": roleSlug,
		"updated":   len(req.Permissions),
	})
}

func (h *Handler) SetDefaultRole(w http.ResponseWriter, r *http.Request) {
	if !h.requireAdmin(w, r) {
		return
	}

	roleSlug := strings.TrimSpace(r.PathValue("slug"))
	if roleSlug == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "slug do cargo é obrigatório"})
		return
	}

	tx, err := h.db.Begin()
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao iniciar transação"})
		return
	}
	defer tx.Rollback()

	var exists int
	if err := tx.QueryRow(`SELECT COUNT(1) FROM roles WHERE slug = ?`, roleSlug).Scan(&exists); err != nil || exists == 0 {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "cargo não encontrado"})
		return
	}

	if _, err := tx.Exec(`UPDATE roles SET is_default = 0`); err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao limpar cargo padrão"})
		return
	}
	if _, err := tx.Exec(`UPDATE roles SET is_default = 1 WHERE slug = ?`, roleSlug); err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao definir cargo padrão"})
		return
	}

	if err := tx.Commit(); err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "erro ao salvar cargo padrão"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]string{"default_role": roleSlug})
}

func (h *Handler) UpdateProfileRole(w http.ResponseWriter, r *http.Request) {
	if !h.requireAdmin(w, r) {
		return
	}

	targetProfileID := strings.TrimSpace(r.PathValue("id"))
	var req UpdateProfileRoleRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "json inválido"})
		return
	}

	roleSlug := strings.TrimSpace(req.RoleSlug)
	if targetProfileID == "" || roleSlug == "" {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "perfil e role_slug são obrigatórios"})
		return
	}

	res, err := h.db.Exec(`
		UPDATE profiles
		SET role_slug = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`, roleSlug, targetProfileID)
	if err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "cargo inválido ou erro ao atualizar"})
		return
	}

	affected, _ := res.RowsAffected()
	if affected == 0 {
		httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "perfil não encontrado"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]string{
		"profile_id": targetProfileID,
		"role_slug":  roleSlug,
	})
}
