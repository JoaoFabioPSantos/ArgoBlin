package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"path/filepath"

	"argoblin/api/internal/database"
)

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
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

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		var dbOK int
		if err := db.QueryRow(`SELECT 1`).Scan(&dbOK); err != nil {
			w.WriteHeader(http.StatusInternalServerError)
			_ = json.NewEncoder(w).Encode(map[string]string{"status": "db_error"})
			return
		}

		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"status":  "ok",
			"db":      dbOK == 1,
			"storage": storageDir,
		})
	})

	log.Printf("API rodando em http://%s", addr)
	if err := http.ListenAndServe(addr, withCORS(mux)); err != nil {
		log.Fatalf("erro no servidor http: %v", err)
	}
}
