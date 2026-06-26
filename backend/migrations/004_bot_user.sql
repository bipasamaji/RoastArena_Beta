-- 004_bot_user.sql
-- Creates the RoastBot system user with a well-known fixed UUID.
-- This record must exist so battles table FK constraints (player1_id, player2_id,
-- winner_id → users.id) are satisfied when the bot participates in a fight.
-- The bot's stats are never updated by the archiver — this row is read-only.

INSERT INTO users (id, email_hash, alias, elo, verified, title)
VALUES (
    '00000000-0000-4000-8000-000000000001',
    '__roastbot__',     -- sentinel value, never used for auth
    'RoastBot',
    1200,              -- starts at 1200 so it looks like a credible opponent
    true,
    'The Machine'
) ON CONFLICT (id) DO NOTHING;
