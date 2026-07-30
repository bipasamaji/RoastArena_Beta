package realtime

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"sort"
	"time"

	"github.com/RajThak-998/rhy/backend/internal/user"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

// Matchmaker scans the Redis queue every MatchmakerTickInterval and pairs
// fighters using a chess.com-style expanding ELO window:
//
//	wait=0s  → search ±50 ELO
//	wait=30s → search ±140 ELO
//	wait=60s → match anyone (forced)
//
// Queue data model in Redis:
//
//	"queue:waiting"        — Set of userIDs currently waiting
//	"queue:user:<id>"      — Hash with field "joined_at" (unix timestamp)
//
// ELOs are batch-fetched from Postgres each tick so the matchmaker always
// uses the authoritative value, not a stale cached one.
type Matchmaker struct {
	rdb  *redis.Client
	db   *pgxpool.Pool
	repo *user.UserRepository
}

func NewMatchmaker(rdb *redis.Client, db *pgxpool.Pool) *Matchmaker {
	return &Matchmaker{rdb: rdb, db: db, repo: user.NewUserRepository(db)}
}

// resolveAliases returns the display aliases for a match's two fighters,
// checking Redis first (see UserRepository.GetAliasesCached) and only
// hitting Postgres for cache misses. BotUserID is special-cased since it
// isn't a real row in the users table.
func (m *Matchmaker) resolveAliases(ctx context.Context, id1, id2 string) (alias1, alias2 string) {
	if id1 == BotUserID {
		_, alias2, _ = m.repo.GetAliasesCached(ctx, m.rdb, id2, id2)
		return BotAlias, alias2
	}
	if id2 == BotUserID {
		alias1, _, _ = m.repo.GetAliasesCached(ctx, m.rdb, id1, id1)
		return alias1, BotAlias
	}
	a1, a2, err := m.repo.GetAliasesCached(ctx, m.rdb, id1, id2)
	if err != nil {
		fmt.Printf("[Matchmaker] alias lookup failed for %s/%s: %v\n", id1, id2, err)
	}
	return a1, a2
}

// queueEntry is a snapshot of one user's queue state for a single tick.
type queueEntry struct {
	userID   string
	elo      int
	joinedAt time.Time
}

// Run is the main loop. It blocks until the process exits.
func (m *Matchmaker) Run() {
	ctx := context.Background()
	ticker := time.NewTicker(MatchmakerTickInterval)
	defer ticker.Stop()

	fmt.Println("[Matchmaker] started — ELO expanding-window algorithm active")

	for range ticker.C {
		m.tick(ctx)
	}
}

// tick is one matchmaking cycle.
func (m *Matchmaker) tick(ctx context.Context) {
	// ── 1. Fetch all queued user IDs ──────────────────────────────────────────
	userIDs, err := m.rdb.SMembers(ctx, "queue:waiting").Result()
	if err != nil || len(userIDs) < 1 {
		return
	}

	fmt.Printf("[Matchmaker] tick: found %d users in queue: %v\n", len(userIDs), userIDs)

	// ── 2. Stale-queue protection: only keep users who are actually online ────
	onlineRaw, err := m.rdb.SMembers(ctx, "online:users").Result()
	onlineSet := make(map[string]bool, len(onlineRaw))
	if err == nil {
		for _, id := range onlineRaw {
			onlineSet[id] = true
		}
	}

	activeIDs := make([]string, 0, len(userIDs))
	for _, id := range userIDs {
		if !onlineSet[id] {
			// User disconnected without cancelling — evict from queue
			m.rdb.SRem(ctx, "queue:waiting", id)
			m.rdb.Del(ctx, "queue:user:"+id)
			fmt.Printf("[Matchmaker] evicted stale entry: %s (not present in online:users)\n", id)
		} else {
			activeIDs = append(activeIDs, id)
		}
	}
	if len(activeIDs) < 1 {
		return
	}

	// ── 3. Batch-fetch ELOs from Postgres ─────────────────────────────────────
	eloMap, err := m.fetchElos(ctx, activeIDs)
	if err != nil {
		fmt.Printf("[Matchmaker] ELO fetch error: %v\n", err)
		return
	}

	// ── 4. Build queue entries with join timestamp from Redis ─────────────────
	now := time.Now()
	entries := make([]queueEntry, 0, len(activeIDs))
	for _, id := range activeIDs {
		joinedAtUnix, err := m.rdb.HGet(ctx, "queue:user:"+id, "joined_at").Int64()
		if err != nil {
			// Hash missing — treat as if they just joined (conservative)
			joinedAtUnix = now.Unix()
		}
		entries = append(entries, queueEntry{
			userID:   id,
			elo:      eloMap[id],
			joinedAt: time.Unix(joinedAtUnix, 0),
		})
	}

	// ── 5. Sort oldest-first so long-waiting users get priority ───────────────
	sort.Slice(entries, func(i, j int) bool {
		return entries[i].joinedAt.Before(entries[j].joinedAt)
	})

	// ── 6. Greedy ELO-range matching ──────────────────────────────────────────
	// O(n²) but the queue is always small in practice.
	matched := make(map[string]bool, len(entries))

	if len(entries) >= 2 {
		for i, a := range entries {
			if matched[a.userID] {
				continue
			}

			waitSecs := now.Sub(a.joinedAt).Seconds()
			var searchRange float64
			if waitSecs <= 10 {
				searchRange = InitialEloRange
			} else {
				searchRange = InitialEloRange + (waitSecs-10)*EloExpandPerSec
			}
			if searchRange > MaxEloRange {
				searchRange = MaxEloRange
			}
			forcedMatch := waitSecs >= MaxWaitSeconds

			bestIdx := -1
			bestDiff := math.MaxFloat64

			for j, b := range entries {
				if j == i || matched[b.userID] {
					continue
				}
				diff := math.Abs(float64(a.elo - b.elo))
				if forcedMatch || diff <= searchRange {
					if diff < bestDiff {
						bestDiff = diff
						bestIdx = j
					}
				}
			}

			if bestIdx >= 0 {
				b := entries[bestIdx]
				matched[a.userID] = true
				matched[b.userID] = true
				fmt.Printf("[Matchmaker] Matching human vs human: %s vs %s\n", a.userID, b.userID)
				m.createMatch(ctx, a, b)
			}
		}
	}

	// ── 7. Fallback to bot match for long-waiting users ────────────────────────
	for _, a := range entries {
		if matched[a.userID] {
			continue
		}
		waitSecs := now.Sub(a.joinedAt).Seconds()
		fmt.Printf("[Matchmaker] user %s has been waiting for %.1fs (threshold before bot fallback: %.1fs)\n", a.userID, waitSecs, BotWaitSeconds)
		if waitSecs >= BotWaitSeconds {
			matched[a.userID] = true
			fmt.Printf("[Matchmaker] threshold exceeded! Matching user %s with RoastBot.\n", a.userID)
			m.createBotMatch(ctx, a)
		}
	}
}

// createBotMatch removes the human user from the queue and publishes match_found with RoastBot.
func (m *Matchmaker) createBotMatch(ctx context.Context, human queueEntry) {
	battleID := uuid.New().String()
	roles := AssignRoles()

	// Atomically remove human user from the queue
	pipe := m.rdb.Pipeline()
	pipe.SRem(ctx, "queue:waiting", human.userID)
	pipe.Del(ctx, "queue:user:"+human.userID)
	if _, err := pipe.Exec(ctx); err != nil {
		fmt.Printf("[Matchmaker] failed to remove matched user from queue for bot match: %v\n", err)
	}

	alias1, alias2 := m.resolveAliases(ctx, human.userID, BotUserID)

	payload := map[string]interface{}{
		"type":           "match_found",
		"battle_id":      battleID,
		"fighter1":       human.userID,
		"fighter2":       BotUserID,
		"fighter1_alias": alias1,
		"fighter2_alias": alias2,
		"roles":          roles,
	}
	data, _ := json.Marshal(payload)
	m.rdb.Publish(ctx, "events:matchmaking", data)

	fmt.Printf("[Matchmaker] bot match created: %s (ELO %d) vs %s (RoastBot) | battle=%s\n",
		human.userID, human.elo, BotAlias, battleID)
}


// createMatch removes both users from the queue and publishes match_found.
func (m *Matchmaker) createMatch(ctx context.Context, a, b queueEntry) {
	battleID := uuid.New().String()
	roles := AssignRoles()

	// Atomically remove both users from the queue
	pipe := m.rdb.Pipeline()
	pipe.SRem(ctx, "queue:waiting", a.userID, b.userID)
	pipe.Del(ctx, "queue:user:"+a.userID)
	pipe.Del(ctx, "queue:user:"+b.userID)
	if _, err := pipe.Exec(ctx); err != nil {
		fmt.Printf("[Matchmaker] failed to remove matched users from queue: %v\n", err)
		// Publish anyway — the hub will handle duplicate-queue guards
	}

	alias1, alias2 := m.resolveAliases(ctx, a.userID, b.userID)

	payload := map[string]interface{}{
		"type":           "match_found",
		"battle_id":      battleID,
		"fighter1":       a.userID,
		"fighter2":       b.userID,
		"fighter1_alias": alias1,
		"fighter2_alias": alias2,
		"roles":          roles,
	}
	data, _ := json.Marshal(payload)
	m.rdb.Publish(ctx, "events:matchmaking", data)

	eloDiff := int(math.Abs(float64(a.elo - b.elo)))
	fmt.Printf("[Matchmaker] match created: %s (ELO %d) vs %s (ELO %d) | diff=%d | battle=%s\n",
		a.userID, a.elo, b.userID, b.elo, eloDiff, battleID)
}

// fetchElos retrieves the current ELO for all given user IDs in one query.
// Missing users (e.g. not yet in DB) get DefaultElo.
func (m *Matchmaker) fetchElos(ctx context.Context, ids []string) (map[string]int, error) {
	rows, err := m.db.Query(ctx,
		`SELECT id::text, elo FROM users WHERE id = ANY($1::uuid[])`, ids)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make(map[string]int, len(ids))
	for rows.Next() {
		var id string
		var elo int
		if err := rows.Scan(&id, &elo); err != nil {
			return nil, err
		}
		result[id] = elo
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// Fill defaults for any IDs not found in DB
	for _, id := range ids {
		if _, ok := result[id]; !ok {
			result[id] = DefaultElo
		}
	}
	return result, nil
}