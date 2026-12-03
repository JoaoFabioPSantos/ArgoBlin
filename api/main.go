package main

import (
	"log"
	"net/http"
	"os"
	"path/filepath"

	"argoblin/api/internal/database"
	"argoblin/api/internal/httpx"
	"argoblin/api/internal/permissions"
	"argoblin/api/internal/profile"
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

	if err := os.MkdirAll(storageDir, 0o755); err != nil {
		log.Fatalf("falha ao criar pasta de storage: %v", err)
	}

	db, err := database.ConnectAndMigrate(dbPath, migrationsDir)
	if err != nil {
		log.Fatalf("falha ao inicializar banco: %v", err)
	}
	defer db.Close()

	// Serviços e Handlers por domínio
	permService := permissions.NewService(db)
	permHandler := permissions.NewHandler(db, permService)
	profileHandler := profile.NewHandler(db, permService)

	// Registro isolado de rotas por módulo
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		httpx.WriteJSON(w, http.StatusOK, map[string]any{"status": "ok", "service": "argoblin-api"})
	})

	profile.RegisterRoutes(mux, profileHandler)
	permissions.RegisterRoutes(mux, permHandler)

	log.Printf("ArGoblin API rodando em http://%s", addr)
	if err := http.ListenAndServe(addr, httpx.WithCORS(mux)); err != nil {
		log.Fatalf("erro no servidor http: %v", err)
	}
}
