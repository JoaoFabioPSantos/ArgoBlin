package main

import (
	"log"
	"net/http"
	"os"
	"path/filepath"

	"argoblin/api/internal/argo"
	"argoblin/api/internal/database"
	"argoblin/api/internal/homelinbrewer"
	"argoblin/api/internal/httpx"
	"argoblin/api/internal/permissions"
	"argoblin/api/internal/profile"
	"argoblin/api/internal/storage"
)

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func main() {
	addr := getEnv("ARGOBLIN_ADDR", "0.0.0.0:8080")
	dbPath := getEnv("ARGOBLIN_DB_PATH", filepath.Join(".", "data", "argoblin.db"))
	migrationsDir := getEnv("ARGOBLIN_MIGRATIONS_DIR", filepath.Join(".", "migrations"))
	storageDir := getEnv("ARGOBLIN_STORAGE_DIR", filepath.Join(".", "storage"))

	store, err := storage.NewLocalDriver(storageDir)
	if err != nil {
		log.Fatalf("falha ao inicializar storage: %v", err)
	}

	db, err := database.ConnectAndMigrate(dbPath, migrationsDir)
	if err != nil {
		log.Fatalf("falha ao inicializar banco: %v", err)
	}
	defer db.Close()

	permService := permissions.NewService(db)
	permHandler := permissions.NewHandler(db, permService)
	profileHandler := profile.NewHandler(db, permService)
	hbHandler := homelinbrewer.NewHandler(db, permService, store)
	argoHandler := argo.NewHandler(db, permService, store)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		httpx.WriteJSON(w, http.StatusOK, map[string]any{"status": "ok", "service": "argoblin-api"})
	})

	profile.RegisterRoutes(mux, profileHandler)
	permissions.RegisterRoutes(mux, permHandler)
	homelinbrewer.RegisterRoutes(mux, hbHandler)
	argo.RegisterRoutes(mux, argoHandler)

	log.Printf("ArGoblin API rodando em http://%s", addr)
	if err := http.ListenAndServe(addr, httpx.WithCORS(mux)); err != nil {
		log.Fatalf("erro no servidor http: %v", err)
	}
}
