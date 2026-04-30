-- backend/scripts/seed.sql

-- 1. Insert Users (using the exact names from your Figma UI screenshot)
INSERT INTO users (id, email_hash, alias, elo, wins, losses, total_battles, win_streak, title, verified) VALUES
('11111111-1111-1111-1111-111111111111', 'hash_flame', 'FlameKing', 1200, 10, 2, 12, 3, 'Top Rooster', true),
('22222222-2222-2222-2222-222222222222', 'hash_neon', 'NeonSlayer', 1500, 45, 10, 55, 8, 'Legend', true),
('33333333-3333-3333-3333-333333333333', 'hash_shadow', 'ShadowByte', 900, 1, 5, 6, 0, 'Newcomer', false),
('44444444-4444-4444-4444-444444444444', 'hash_code', 'CodeBreaker', 1050, 5, 4, 9, 1, 'Hustler', false)
ON CONFLICT (email_hash) DO NOTHING;

-- 2. Insert Past Battles
INSERT INTO battles (id, player1_id, player2_id, winner_id, p1_elo_before, p2_elo_before, started_at, ended_at, elo_delta, vote_count, status, spectator_peak) VALUES
-- Battle 1: FlameKing vs NeonSlayer (NeonSlayer won)
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 1210, 1490, NOW() - INTERVAL '1 day 1 hour', NOW() - INTERVAL '1 day', 10, 2, 'completed', 150),
-- Battle 2: ShadowByte vs CodeBreaker (CodeBreaker won)
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444', '44444444-4444-4444-4444-444444444444', 910, 1040, NOW() - INTERVAL '2 hours 10 mins', NOW() - INTERVAL '2 hours', 10, 0, 'completed', 45)
ON CONFLICT (id) DO NOTHING;

-- 3. Insert Archived Battle Messages (Directly matching your Figma screenshot!)
INSERT INTO battle_messages (battle_id, sender_id, content, sent_at) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'You roast like a microwave - technically heating things up but nobody''s impressed 💀', NOW() - INTERVAL '1 day 50 mins'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'At least my roasts don''t need subtitles to be understood 👁', NOW() - INTERVAL '1 day 49 mins'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'Both elite rn 🔥🔥 chat is absolutely WILD', NOW() - INTERVAL '1 day 48 mins'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'I''ve seen better wordplay in a kindergarten rap battle 🎤', NOW() - INTERVAL '1 day 47 mins'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'Coming from someone whose best burn is copy-pasted? Rich. 💎', NOW() - INTERVAL '1 day 46 mins'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'rekt 💀💀💀', NOW() - INTERVAL '1 day 45 mins');

-- 4. Insert Votes for Battle 1
INSERT INTO votes (battle_id, voter_id, voted_for) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', '22222222-2222-2222-2222-222222222222')
ON CONFLICT DO NOTHING;
