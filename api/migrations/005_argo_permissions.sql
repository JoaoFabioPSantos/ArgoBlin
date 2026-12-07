-- +goose Up
INSERT OR IGNORE INTO permissions (key, module, description) VALUES
    ('argo.manage_items', 'argo', 'Criar expedições, gerenciar moedas/tetos, lojas, estoques e inventários de personagens.');

INSERT OR IGNORE INTO role_permissions (role_slug, permission_key) VALUES
    ('gm', 'argo.manage_items');