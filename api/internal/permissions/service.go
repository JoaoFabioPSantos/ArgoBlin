package permissions

import (
	"database/sql"
	"fmt"
)

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

// HasPermission verifica se o perfil ativo possui a permissão solicitada via seu cargo.
func (s *Service) HasPermission(profileID string, permKey string) (bool, error) {
	if profileID == "" {
		return false, nil
	}

	var allowed int
	err := s.db.QueryRow(`
		SELECT rp.allowed
		FROM profiles p
		INNER JOIN role_permissions rp ON rp.role_slug = p.role_slug
		WHERE p.id = ? AND rp.permission_key = ?
	`, profileID, permKey).Scan(&allowed)

	if err == sql.ErrNoRows {
		return false, nil
	}
	if err != nil {
		return false, fmt.Errorf("verificar permissão %s: %w", permKey, err)
	}
	return allowed == 1, nil
}

// EffectivePermissionsByProfile retorna a lista de chaves permitidas para o perfil.
func (s *Service) EffectivePermissionsByProfile(profileID string) ([]string, error) {
	rows, err := s.db.Query(`
		SELECT rp.permission_key
		FROM profiles p
		INNER JOIN role_permissions rp ON rp.role_slug = p.role_slug
		WHERE p.id = ? AND rp.allowed = 1
		ORDER BY rp.permission_key ASC
	`, profileID)
	if err != nil {
		return nil, fmt.Errorf("listar permissões do perfil: %w", err)
	}
	defer rows.Close()

	perms := make([]string, 0)
	for rows.Next() {
		var key string
		if err := rows.Scan(&key); err != nil {
			return nil, err
		}
		perms = append(perms, key)
	}
	return perms, nil
}
