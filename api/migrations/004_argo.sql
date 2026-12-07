-- +goose Up

-- 1. Expedições / Campanhas (isolam moedas, lojas, itens e personagens)
CREATE TABLE IF NOT EXISTS argo_expeditions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
    created_by TEXT NOT NULL REFERENCES profiles(id),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Personagens por Expedição (um mesmo jogador pode ter personagens diferentes em cada expedição)
CREATE TABLE IF NOT EXISTS argo_characters (
    id TEXT PRIMARY KEY,
    expedition_id TEXT NOT NULL REFERENCES argo_expeditions(id) ON DELETE CASCADE,
    profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_argo_characters_expedition ON argo_characters(expedition_id);
CREATE INDEX IF NOT EXISTS idx_argo_characters_profile ON argo_characters(profile_id);

-- 3. Monetários da Expedição (teto máximo controlado pelo Mestre e símbolo visual)
CREATE TABLE IF NOT EXISTS argo_currencies (
    id TEXT PRIMARY KEY,
    expedition_id TEXT NOT NULL REFERENCES argo_expeditions(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    symbol TEXT NOT NULL DEFAULT '◈',
    total_supply INTEGER NOT NULL DEFAULT 0 CHECK (total_supply >= 0),
    created_by TEXT NOT NULL REFERENCES profiles(id),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (expedition_id, code)
);

CREATE INDEX IF NOT EXISTS idx_argo_currencies_expedition ON argo_currencies(expedition_id);

-- 4. Saldo monetário por Personagem
CREATE TABLE IF NOT EXISTS argo_wallet_balances (
    id TEXT PRIMARY KEY,
    character_id TEXT NOT NULL REFERENCES argo_characters(id) ON DELETE CASCADE,
    currency_id TEXT NOT NULL REFERENCES argo_currencies(id) ON DELETE CASCADE,
    balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (character_id, currency_id)
);

CREATE INDEX IF NOT EXISTS idx_argo_wallet_character ON argo_wallet_balances(character_id);

-- 5. Lojas da Expedição (controladas pelo Mestre)
CREATE TABLE IF NOT EXISTS argo_shops (
    id TEXT PRIMARY KEY,
    expedition_id TEXT NOT NULL REFERENCES argo_expeditions(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    is_open INTEGER NOT NULL DEFAULT 1,
    created_by TEXT NOT NULL REFERENCES profiles(id),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_argo_shops_expedition ON argo_shops(expedition_id);

-- 6. Itens (em loja à venda com escassez OR no inventário de um personagem)
CREATE TABLE IF NOT EXISTS argo_items (
    id TEXT PRIMARY KEY,
    expedition_id TEXT NOT NULL REFERENCES argo_expeditions(id) ON DELETE CASCADE,
    shop_id TEXT REFERENCES argo_shops(id) ON DELETE SET NULL,
    owner_character_id TEXT REFERENCES argo_characters(id) ON DELETE SET NULL,

    -- Atributos mínimos exigidos
    name TEXT NOT NULL,
    physical_desc TEXT NOT NULL DEFAULT '',
    game_desc TEXT NOT NULL DEFAULT '',
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),

    -- Foto opcional armazenada via storage local
    storage_key TEXT NOT NULL DEFAULT '',
    image_mime TEXT NOT NULL DEFAULT '',
    image_size INTEGER NOT NULL DEFAULT 0,

    -- Preço na loja (quando shop_id IS NOT NULL)
    price_currency_id TEXT REFERENCES argo_currencies(id) ON DELETE SET NULL,
    price_amount INTEGER NOT NULL DEFAULT 0 CHECK (price_amount >= 0),

    created_by TEXT NOT NULL REFERENCES profiles(id),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_argo_items_expedition ON argo_items(expedition_id);
CREATE INDEX IF NOT EXISTS idx_argo_items_shop ON argo_items(shop_id);
CREATE INDEX IF NOT EXISTS idx_argo_items_owner ON argo_items(owner_character_id);

-- 7. Trocas entre Personagens na mesma Expedição
CREATE TABLE IF NOT EXISTS argo_trades (
    id TEXT PRIMARY KEY,
    expedition_id TEXT NOT NULL REFERENCES argo_expeditions(id) ON DELETE CASCADE,
    from_character_id TEXT NOT NULL REFERENCES argo_characters(id) ON DELETE CASCADE,
    to_character_id TEXT NOT NULL REFERENCES argo_characters(id) ON DELETE CASCADE,

    -- Item oferecido (opcional, com quantidade)
    offered_item_id TEXT REFERENCES argo_items(id) ON DELETE SET NULL,
    offered_quantity INTEGER NOT NULL DEFAULT 0 CHECK (offered_quantity >= 0),

    -- Monetário oferecido (opcional)
    currency_id TEXT REFERENCES argo_currencies(id) ON DELETE SET NULL,
    currency_amount INTEGER NOT NULL DEFAULT 0 CHECK (currency_amount >= 0),

    -- Valor simbólico / motivo (ex.: "Perdeu a aposta")
    symbolic_note TEXT NOT NULL DEFAULT '',

    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME
);

CREATE INDEX IF NOT EXISTS idx_argo_trades_expedition ON argo_trades(expedition_id);
CREATE INDEX IF NOT EXISTS idx_argo_trades_to_char ON argo_trades(to_character_id);

-- 8. Anotações pessoais do próprio jogador por Personagem (livres ou vinculadas a um item)
CREATE TABLE IF NOT EXISTS argo_player_notes (
    id TEXT PRIMARY KEY,
    character_id TEXT NOT NULL REFERENCES argo_characters(id) ON DELETE CASCADE,
    item_id TEXT REFERENCES argo_items(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_argo_player_notes_character ON argo_player_notes(character_id);

-- Expedição inicial padrão para facilitar o primeiro acesso
INSERT OR IGNORE INTO argo_expeditions (id, name, description, status, created_by)
SELECT 'exp_default', 'Expedição Inicial', 'Expedição padrão do grupo.', 'active', id
FROM profiles
ORDER BY created_at ASC
LIMIT 1;