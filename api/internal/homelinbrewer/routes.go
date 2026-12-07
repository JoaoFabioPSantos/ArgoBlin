package homelinbrewer

import "net/http"

func RegisterRoutes(mux *http.ServeMux, h *Handler) {
	mux.HandleFunc("GET /api/homelinbrewer/tree", h.GetTree)
	mux.HandleFunc("POST /api/homelinbrewer/folders", h.CreateFolder)
	mux.HandleFunc("DELETE /api/homelinbrewer/folders/{id}", h.DeleteFolder)
	mux.HandleFunc("POST /api/homelinbrewer/entries/rule", h.CreateRuleEntry)
	mux.HandleFunc("POST /api/homelinbrewer/entries/upload", h.UploadFileEntry)
	mux.HandleFunc("PATCH /api/homelinbrewer/entries/{id}/status", h.UpdateEntryStatus)
	mux.HandleFunc("DELETE /api/homelinbrewer/entries/{id}", h.DeleteEntry)
	mux.HandleFunc("GET /api/homelinbrewer/files/{id}/raw", h.ServeRawFile)
}
