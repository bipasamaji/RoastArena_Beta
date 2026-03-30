create EXTENSION if NOT EXISTS "pgcrypto";                                                                                          

CREATE TABLE battles(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    player1_id UUID REFERENCES users(id),
    player2_id UUID REFERENCES users(id),
    winner_id UUID REFERENCES  users(id),
    p1_elo_before INT,
    p2_elo_before INT,
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    elo_delta INT,
    vote_count INT DEFAULT 0,
    status TEXT CHECK (status IN ('active', 'completed', 'abandoned', 'reported')),
    spectator_peak INT DEFAULT 0
);                  

create TABLE battle_messages(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    battle_id UUID REFERENCES battles(id),
    sender_id UUID REFERENCES users(id),
    content TEXT,
    filtered BOOLEAN DEFAULT FALSE,
    flagged BOOLEAN DEFAULT FALSE,
    mod_score FLOAT,
    sent_at TIMESTAMPTZ DEFAULT NOW()
);

create TABLE votes(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    battle_id UUID REFERENCES battles(id),
    voter_id UUID REFERENCES users(id),
    voted_for UUID REFERENCES users(id),
    cast_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(battle_id, voter_id)
);


create TABLE elo_events(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    delta INT, 
    reason TEXT,
    battle_id UUID REFERENCES battles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);



--indexes--
CREATE INDEX idx_battles_p1 ON battles (player1_id, started_at DESC);
CREATE INDEX idx_battles_p2 ON battles (player2_id, started_at DESC);