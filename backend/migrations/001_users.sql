-- [001_users.sql](http://_vscodecontentref_/1)
-- Non-destructive baseline migration. Never drop production tables here.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email_hash TEXT UNIQUE NOT NULL,
    alias TEXT UNIQUE NOT NULL,
    elo INT DEFAULT 100,
    wins INT DEFAULT 0,
    losses INT DEFAULT 0,
    total_battles INT DEFAULT 0,
    win_streak INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_active TIMESTAMPTZ,
    banned_at TIMESTAMPTZ,
    shadow_ban BOOLEAN DEFAULT FALSE,
    title TEXT DEFAULT 'Newcomer',
    verified BOOLEAN DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_users_elo
    ON users (elo DESC)
    WHERE banned_at IS NULL;