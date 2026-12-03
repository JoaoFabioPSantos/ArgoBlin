package profile

import "net/http"

func RegisterRoutes(mux *http.ServeMux, h *Handler) {
	mux.HandleFunc("GET /api/profiles", h.ListProfiles)
	mux.HandleFunc("POST /api/profiles", h.CreateProfile)
	mux.HandleFunc("POST /api/profiles/login", h.LoginProfile)
	mux.HandleFunc("GET /api/me", h.Me)
}
