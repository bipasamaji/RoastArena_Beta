package realtime

import "testing"

func TestParseBattleEnded(t *testing.T) {
	tests := []struct {
		name        string
		payload     string
		wantBattle  string
		wantForfeit string
	}{
		{
			name:        "forfeit event",
			payload:     `{"battle_id":"b-1","reason":"battle_timeout","forfeited_by":"u-9"}`,
			wantBattle:  "b-1",
			wantForfeit: "u-9",
		},
		{
			name:       "clean end has no forfeiter",
			payload:    `{"battle_id":"b-2","reason":"battle_timeout","forfeited_by":""}`,
			wantBattle: "b-2",
		},
		{
			// The hub published bare battle IDs before forfeits existed. A
			// deploy can leave one of those in flight; it must still archive
			// rather than being dropped or treated as a forfeit.
			name:       "legacy bare battle id",
			payload:    "3f2b1c9e-0000-4000-8000-000000000001",
			wantBattle: "3f2b1c9e-0000-4000-8000-000000000001",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			battleID, forfeitedBy := parseBattleEnded(tt.payload)
			if battleID != tt.wantBattle {
				t.Errorf("battleID = %q, want %q", battleID, tt.wantBattle)
			}
			if forfeitedBy != tt.wantForfeit {
				t.Errorf("forfeitedBy = %q, want %q", forfeitedBy, tt.wantForfeit)
			}
		})
	}
}

// The forfeit winner is picked inline in processBattle (which needs Redis and
// Postgres to run), so the selection rule is pinned here on its own: whoever
// walked out loses, and a forfeitedBy that names neither fighter — a garbled
// event, say — must fall through to the judge rather than silently handing the
// win to fighter1.
func TestForfeitWinnerSelection(t *testing.T) {
	const f1, f2 = "fighter-1", "fighter-2"

	decide := func(forfeitedBy string) (winner string, byForfeit bool) {
		byForfeit = forfeitedBy != "" && (forfeitedBy == f1 || forfeitedBy == f2)
		if !byForfeit {
			return "", false
		}
		winner = f1
		if forfeitedBy == f1 {
			winner = f2
		}
		return winner, true
	}

	if w, ok := decide(f1); !ok || w != f2 {
		t.Errorf("fighter1 forfeits: got winner=%q byForfeit=%v, want %q true", w, ok, f2)
	}
	if w, ok := decide(f2); !ok || w != f1 {
		t.Errorf("fighter2 forfeits: got winner=%q byForfeit=%v, want %q true", w, ok, f1)
	}
	if _, ok := decide(""); ok {
		t.Error("no forfeiter: should fall through to the judge")
	}
	if _, ok := decide("someone-else"); ok {
		t.Error("unknown forfeiter: should fall through to the judge")
	}
}
