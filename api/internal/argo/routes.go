package argo

import "net/http"

func RegisterRoutes(mux *http.ServeMux, h *Handler) {
	mux.HandleFunc("GET /api/argo/state", h.GetState)
	mux.HandleFunc("POST /api/argo/expeditions", h.CreateExpedition)
	mux.HandleFunc("POST /api/argo/characters", h.CreateCharacter)
	mux.HandleFunc("POST /api/argo/currencies", h.CreateCurrency)
	mux.HandleFunc("PATCH /api/argo/currencies/{id}/distribute", h.DistributeCurrency)
	mux.HandleFunc("POST /api/argo/shops", h.CreateShop)
	mux.HandleFunc("POST /api/argo/shops/{id}/items", h.AddShopItem)
	mux.HandleFunc("POST /api/argo/shop-items/{id}/buy", h.BuyShopItem)
	mux.HandleFunc("POST /api/argo/trades", h.CreateTrade)
	mux.HandleFunc("POST /api/argo/trades/{id}/respond", h.RespondTrade)
	mux.HandleFunc("POST /api/argo/master/items/grant", h.MasterGrantItem)
	mux.HandleFunc("POST /api/argo/master/items/revoke", h.MasterRevokeItem)
	mux.HandleFunc("POST /api/argo/master/items/transfer", h.MasterTransferItem)
	mux.HandleFunc("POST /api/argo/notes", h.CreateNote)
	mux.HandleFunc("DELETE /api/argo/notes/{id}", h.DeleteNote)
	mux.HandleFunc("GET /api/argo/items/{id}/image", h.ServeItemImage)
}
