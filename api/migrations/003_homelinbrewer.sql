-- +goose Up
CREATE TABLE IF NOT EXISTS hb_folders (
    id TEXT PRIMARY KEY,
    parent_id TEXT REFERENCES hb_folders(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    created_by TEXT NOT NULL REFERENCES profiles(id),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_hb_folders_parent_id ON hb_folders(parent_id);

CREATE TABLE IF NOT EXISTS hb_rule_templates (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    fields_json TEXT NOT NULL DEFAULT '[]',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hb_entries (
    id TEXT PRIMARY KEY,
    folder_id TEXT NOT NULL REFERENCES hb_folders(id) ON DELETE CASCADE,
    entry_type TEXT NOT NULL CHECK (entry_type IN ('rule', 'pdf', 'image')),
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved')),
    template_id TEXT REFERENCES hb_rule_templates(id) ON DELETE SET NULL,

    -- Os 4 pilares de uma Regra Homebrew
    trigger_text TEXT NOT NULL DEFAULT '',
    variables_text TEXT NOT NULL DEFAULT '',
    resolution_text TEXT NOT NULL DEFAULT '',
    consequence_text TEXT NOT NULL DEFAULT '',

    -- Campos extras para modelos específicos (ex.: classe de sistema, magia, item)
    extra_fields_json TEXT NOT NULL DEFAULT '{}',

    -- Metadados para arquivos (PDF ou Imagem) salvos no driver de storage local
    storage_key TEXT NOT NULL DEFAULT '',
    original_filename TEXT NOT NULL DEFAULT '',
    mime_type TEXT NOT NULL DEFAULT '',
    file_size INTEGER NOT NULL DEFAULT 0,

    created_by TEXT NOT NULL REFERENCES profiles(id),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_hb_entries_folder_id ON hb_entries(folder_id);
CREATE INDEX IF NOT EXISTS idx_hb_entries_entry_type ON hb_entries(entry_type);

-- Seed inicial: Modelos de regra para facilitar expansão futura (ex.: classes de sistema)
INSERT OR IGNORE INTO hb_rule_templates (id, slug, name, description, fields_json) VALUES
    ('tpl_standard_4p', 'standard_4_pillars', 'Regra Padrão (4 Pilares)', 'Estrutura base com Gatilho, Variáveis/Modificadores, Resolução e Consequência.', '[]'),
    ('tpl_system_class', 'system_class', 'Classe de Sistema (Modelo)', 'Estrutura preparada para classes específicas de sistema (atributos-chave, progressão e habilidades).', '[{"key":"system_name","label":"Sistema"},{"key":"key_attributes","label":"Atributos-chave"},{"key":"progression_notes","label":"Progressão e Habilidades"}]');