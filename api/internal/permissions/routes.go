package permissions

import "net/http"

func RegisterRoutes(mux *http.ServeMux, h *Handler) {
	mux.HandleFunc("GET /api/admin/roles-matrix", h.GetRolesMatrix)
	mux.HandleFunc("PUT /api/admin/roles/{slug}/permissions", h.UpdateRolePermissions)
	mux.HandleFunc("PUT /api/admin/roles/{slug}/default", h.SetDefaultRole)
	mux.HandleFunc("PATCH /api/admin/profiles/{id}/role", h.UpdateProfileRole)
}
