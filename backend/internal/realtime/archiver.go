package realtime

import (
	"context"
	"encoding/json"
	"fmt"
	"strconv"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

const eloDelta = 25 // fixed ELO change per battle

// Archiver is a background worker that persists completed battles to PostgreSQL.
// It is deliberately single-goroutine so battle archiving is serial — this
// eliminates any possibility of concurrent ELO updates for the same user.
type Archiver struct {
	rdb   *redis.Client
	db    *pgxpool.Pool
	judge *JudgeService
}

func NewArchiver(rdb *redis.Client, db *pgxpool.Pool, judge *JudgeService) *Archiver {
	return &Archiver{
		rdb:   rdb,
		db:    db,
		judge: judge,
	}
}

func (a *Archiver) Run() {
	ctx := context.Background()
	pubsub := a.rdb.Subscribe(ctx, "events:battle_ended")
	defer pubsub.Close()

	fmt.Println("[Archiver] listening for ended battles ...")

	for msg := range pubsub.Channel() {
		battleID := msg.Payload
		a.processBattle(ctx, battleID)
	}
}

// processBattle runs the full post-battle pipeline for one battle.
// Order: Judge → Announce winner → Write to DB → Cleanup Redis
func (a *Archiver) processBattle(ctx context.Context, battleID string) {
	infoKey := "battle:" + battleID + ":info"
	msgsKey := "battle:" + battleID + ":msgs"

	// ── 1. Fetch battle metadata ───────────────────────────────────────────────
	info, err := a.rdb.HGetAll(ctx, infoKey).Result()
	if err != nil || len(info) == 0 {
		fmt.Printf("[Archiver] battle info not found for %s: %v\n", battleID, err)
		return
	}

	fighter1 := info["fighter1"]
	fighter2 := info["fighter2"]
	startedAtUnix, _ := strconv.ParseInt(info["started_at"], 10, 64)
	startedAt := time.Unix(startedAtUnix, 0)
	endedAt := time.Now()

	rolesRaw := info["roles"]
	var roles MatchRoles
	if rolesRaw != "" {
		_ = json.Unmarshal([]byte(rolesRaw), &roles)
	}

	var rolesVal *string
	if rolesRaw != "" {
		rolesVal = &rolesRaw
	}

	// ── 2. Fetch and parse messages ────────────────────────────────────────────
	rawMsgs, err := a.rdb.LRange(ctx, msgsKey, 0, -1).Result()
	if err != nil {
		fmt.Printf("[Archiver] failed to fetch messages for battle %s: %v\n", battleID, err)
		return
	}

	var messages []WSMessage
	for _, raw := range rawMsgs {
		var m WSMessage
		if err := json.Unmarshal([]byte(raw), &m); err == nil {
			messages = append(messages, m)
		}
	}

	// ── 3. Judge decides the winner ────────────────────────────────────────────
	winnerID, err := a.judge.Decide(ctx, fighter1, fighter2, roles, messages)
	if err != nil {
		fmt.Printf("[Archiver] judge error for battle %s: %v\n", battleID, err)
		return
	}
	loserID := fighter2
	if winnerID == fighter2 {
		loserID = fighter1
	}

	// ── 4. Snapshot ELOs before updating ──────────────────────────────────────
	elo1, elo2, err := a.getElos(ctx, fighter1, fighter2)
	if err != nil {
		fmt.Printf("[Archiver] failed to fetch ELOs for battle %s: %v\n", battleID, err)
		return
	}

	winnerEloBefore, loserEloBefore := elo1, elo2
	if winnerID == fighter2 {
		winnerEloBefore, loserEloBefore = elo2, elo1
	}
	winnerEloAfter := winnerEloBefore + eloDelta
	loserEloAfter := loserEloBefore - eloDelta
	if loserEloAfter < 0 {
		loserEloAfter = 0
	}

	// ── 5. Publish battle_result so Hub can broadcast to frontends ─────────────
	resultPayload, _ := json.Marshal(map[string]interface{}{
		"type":              "battle_result",
		"battle_id":         battleID,
		"winner_id":         winnerID,
		"loser_id":          loserID,
		"winner_elo_before": winnerEloBefore,
		"winner_elo_after":  winnerEloAfter,
		"loser_elo_before":  loserEloBefore,
		"loser_elo_after":   loserEloAfter,
		"elo_delta":         eloDelta,
	})
	a.rdb.Publish(ctx, "events:battle_result", resultPayload)

	// Terminal log for cross-checking (as requested — no frontend yet)
	fmt.Printf("\n[Judge Result] Battle: %s\n", battleID)
	fmt.Printf("  ✅ Winner : %s  ELO %d → %d (+%d)\n", winnerID, winnerEloBefore, winnerEloAfter, eloDelta)
	fmt.Printf("  ❌ Loser  : %s  ELO %d → %d (-%d)\n", loserID, loserEloBefore, loserEloAfter, eloDelta)
	fmt.Println()

	// ── 6–9. Atomically write battle result to Postgres ──────────────────────
	// All four writes (battle record, winner stats, loser stats, ELO audit)
	// are wrapped in a single transaction. A crash between any of them would
	// previously leave inconsistent ELO/stat state with no way to reconcile.
	p1EloB, p2EloB := elo1, elo2
	tx, err := a.db.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		fmt.Printf("[Archiver] failed to begin tx for battle %s: %v\n", battleID, err)
		return
	}
	defer tx.Rollback(ctx) // no-op after a successful Commit

	_, err = tx.Exec(ctx, `
		INSERT INTO battles (id, player1_id, player2_id, winner_id, p1_elo_before, p2_elo_before, elo_delta, started_at, ended_at, status, roles)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'completed', $10)
		ON CONFLICT (id) DO NOTHING
	`, battleID, fighter1, fighter2, winnerID, p1EloB, p2EloB, eloDelta, startedAt, endedAt, rolesVal)
	if err != nil {
		fmt.Printf("[Archiver] failed to insert battle %s: %v\n", battleID, err)
		return
	}

	_, err = tx.Exec(ctx, `
		UPDATE users
		SET elo = elo + $1, wins = wins + 1, total_battles = total_battles + 1, win_streak = win_streak + 1
		WHERE id = $2
	`, eloDelta, winnerID)
	if err != nil {
		fmt.Printf("[Archiver] failed to update winner %s: %v\n", winnerID, err)
		return
	}

	_, err = tx.Exec(ctx, `
		UPDATE users
		SET elo = GREATEST(elo - $1, 0), losses = losses + 1, total_battles = total_battles + 1, win_streak = 0
		WHERE id = $2
	`, eloDelta, loserID)
	if err != nil {
		fmt.Printf("[Archiver] failed to update loser %s: %v\n", loserID, err)
		return
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO elo_events (user_id, delta, reason, battle_id)
		VALUES ($1, $2, 'win', $3), ($4, $5, 'loss', $6)
	`, winnerID, eloDelta, battleID, loserID, -eloDelta, battleID)
	if err != nil {
		fmt.Printf("[Archiver] failed to insert elo_events for battle %s: %v\n", battleID, err)
		return
	}

	if err := tx.Commit(ctx); err != nil {
		fmt.Printf("[Archiver] tx commit failed for battle %s: %v\n", battleID, err)
		return
	}
	fmt.Printf("[Archiver] battle record + ELO committed atomically for battle %s\n", battleID)

	// ── 10. Bulk insert messages (outside tx — non-fatal audit trail) ──────────
	if len(messages) > 0 {
		var msgRows [][]any
		for _, m := range messages {
			msgRows = append(msgRows, []any{
				battleID,
				m.SenderID,
				m.Payload,
				time.UnixMilli(m.Timestamp),
			})
		}
		_, err = a.db.CopyFrom(
			ctx,
			pgx.Identifier{"battle_messages"},
			[]string{"battle_id", "sender_id", "content", "sent_at"},
			pgx.CopyFromRows(msgRows),
		)
		if err != nil {
			fmt.Printf("[Archiver] bulk message insert failed for battle %s: %v\n", battleID, err)
		} else {
			fmt.Printf("[Archiver] archived %d messages for battle %s\n", len(messages), battleID)
		}
	}

	// ── 11. Cleanup Redis ──────────────────────────────────────────────────────
	a.rdb.Del(ctx, infoKey, msgsKey)
	fmt.Printf("[Archiver] battle %s fully processed and cleaned up\n", battleID)

}

// getElos fetches the current ELO for both fighters in one query.
func (a *Archiver) getElos(ctx context.Context, f1, f2 string) (int, int, error) {
	rows, err := a.db.Query(ctx, `SELECT id::text, elo FROM users WHERE id = ANY($1::uuid[])`, []string{f1, f2})
	if err != nil {
		return 0, 0, err
	}
	defer rows.Close()

	m := make(map[string]int)
	for rows.Next() {
		var id string
		var elo int
		if err := rows.Scan(&id, &elo); err != nil {
			return 0, 0, err
		}
		m[id] = elo
	}
	return m[f1], m[f2], rows.Err()
}
