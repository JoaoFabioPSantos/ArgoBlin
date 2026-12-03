-- +goose Up
CREATE TABLE IF NOT EXISTS roles (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
    is_system INTEGER NOT NULL DEFAULT 0 CHECK (is_system IN (0, 1)),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS permissions (
    key TEXT PRIMARY KEY,
    module TEXT NOT NULL,
    description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_slug TEXT NOT NULL REFERENCES roles(slug) ON DELETE CASCADE,
    permission_key TEXT NOT NULL REFERENCES permissions(key) ON DELETE CASCADE,
    allowed INTEGER NOT NULL DEFAULT 0 CHECK (allowed IN (0, 1)),
    PRIMARY KEY (role_slug, permission_key)
);

CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    pin TEXT NOT NULL,
    role_slug TEXT NOT NULL REFERENCES roles(slug),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Seed: Cargos iniciais (Jogador como default de entrada)
INSERT OR IGNORE INTO roles (slug, name, is_default, is_system) VALUES
    ('gm', 'Mestre', 0, 1),
    ('player', 'Jogador', 1, 1);

-- Seed: Catálogo inicial de permissões por módulo
INSERT OR IGNORE INTO permissions (key, module, description) VALUES
    ('core.admin.roles', 'core', 'Administrar cargos, permissão default e atribuições de usuários'),
    ('files.upload', 'files', 'Enviar arquivos e anexos para o armazenamento local'),
    ('files.manage', 'files', 'Organizar, renomear e vincular arquivos nos módulos'),
    ('files.delete', 'files', 'Remover arquivos permanentemente do sistema'),
    ('homelinbrewer.publish', 'homelinbrewer', 'Publicar regras e materiais no HomelinBrewer'),
    ('homelinbrewer.validate', 'homelinbrewer', 'Validar ou moderar regras enviadas pela mesa'),
    ('argo.trade', 'argo', 'Realizar trocas de itens e moedas entre personagens'),
    ('argo.manage_all', 'argo', 'Administrar inventários, moedas e itens de todos os jogadores e NPCs');

-- Seed: Permissões do Mestre (todas ativas)
INSERT OR IGNORE INTO role_permissions (role_slug, permission_key, allowed)
SELECT 'gm', key, 1 FROM permissions;

-- Seed: Permissões padrão do Jogador
INSERT OR IGNORE INTO role_permissions (role_slug, permission_key, allowed) VALUES
    ('player', 'core.admin.roles', 0),
    ('player', 'files.upload', 1),
    ('player', 'files.manage', 0),
    ('player', 'files.delete', 0),
    ('player', 'homelinbrewer.publish', 1),
    ('player', 'homelinbrewer.validate', 0),
    ('player', 'argo.trade', 1),
    ('player', 'argo.manage_all', 0);

-- +goose Down
DROP TABLE IF EXISTS profiles;
DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS permissions;
DROP TABLE IF EXISTS roles;