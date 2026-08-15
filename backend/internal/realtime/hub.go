package realtime

import (
	"context"
	"encoding/json"
	"fmt"
	"math/rand"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/redis/go-redis/v9"
	"google.golang.org/genai"
)

const (
	BattleDuration     = 3 * time.Minute
	BattleTickInterval = 30 * time.Second
	ReconnectWindow    = 1 * time.Minute
)

// Hub is the central nervous system of the arena. It owns ALL in-memory state
// and is the single goroutine that mutates that state (via its select loop),
// eliminating data races without any locks on the maps themselves.
type Hub struct {
	// Core connection registry
	clients map[string]*Client // userID → client

	// Battle room membership
	fighters   map[string]map[*Client]bool // battleID → set of fighter clients
	spectators map[string]map[*Client]bool // battleID → set of spectator clients

	// Reverse lookup: userID → battleID (set on match_found, cleared on cleanup)
	userBattles map[string]string

	// Active matches map
	matches map[string]*Match

	// Active battle timers (BattleDuration hard limit)
	battleTimers map[string]*time.Timer
	// Per-battle ticker goroutine cancel functions
	battleTickCancels map[string]context.CancelFunc

	// Reconnect grace timers: userID → pending timer
	reconnectTimers map[string]*time.Timer
	// Snapshot of what battle a user was in when they disconnected
	reconnectBattle map[string]pendingReconnect

	// Participants of battles that have ended but whose battle_result (the
	// archiver's AI-judge verdict) hasn't arrived yet. endBattle tears down
	// fighters/spectators immediately, but the verdict is published seconds
	// later — without this snapshot there is no room left to deliver it to.
	endedParticipants map[string]*endedBattle

	// Infrastructure
	rdb         *redis.Client
	register    chan *Client
	unregister  chan *Client
	incoming    chan ClientMessage
	validator   TokenValidator
	redisEvents chan []byte
	genaiClient *genai.Client

	// timerEvents feeds timer-fired actions back into the main select loop
	// safely (timers fire in their own goroutines, not the hub goroutine).
	timerEvents chan timerEvent

	mu sync.Mutex // protects battleTimers / battleTickCancels / reconnectTimers only
}

// endedBattle is a snapshot of who was in a battle room at teardown, kept
// just long enough to deliver the archiver's battle_result to them.
type endedBattle struct {
	userIDs []string
	endedAt time.Time
}

// How long a battle's participant snapshot is retained waiting for its
// battle_result. Generous — the judge is a Gemini call plus a DB write — but
// bounded so a battle whose archiving fails outright can't leak the entry.
const endedBattleRetention = 2 * time.Minute

type timerEventKind int

const (
	evBattleTimeout timerEventKind = iota
	evReconnectExpired
)

type timerEvent struct {
	kind     timerEventKind
	battleID string
	userID   string // for evReconnectExpired
}

// pendingReconnect is a fighter's disconnect grace record: the battle they
// walked out of and when. The timestamp settles who forfeits when both fighters
// abandon the same battle — the one who left first owns the loss.
type pendingReconnect struct {
	battleID string
	since    time.Time
}

type ClientMessage struct {
	client  *Client
	message WSMessage
}

type TokenValidator func(token string) (userID string, err error)

// ─── Constructor ──────────────────────────────────────────────────────────────

func NewHub(validator TokenValidator, rdb *redis.Client) *Hub {
	genaiClient, err := genai.NewClient(context.Background(), nil)
	if err != nil {
		fmt.Printf("[Hub] Failed to initialize genai client: %v\n", err)
	}

	return &Hub{
		clients:           make(map[string]*Client),
		fighters:          make(map[string]map[*Client]bool),
		spectators:        make(map[string]map[*Client]bool),
		userBattles:       make(map[string]string),
		matches:           make(map[string]*Match),
		battleTimers:      make(map[string]*time.Timer),
		battleTickCancels: make(map[string]context.CancelFunc),
		reconnectTimers:   make(map[string]*time.Timer),
		reconnectBattle:   make(map[string]pendingReconnect),
		endedParticipants: make(map[string]*endedBattle),
		rdb:               rdb,
		register:          make(chan *Client),
		unregister:        make(chan *Client),
		incoming:          make(chan ClientMessage),
		validator:         validator,
		redisEvents:       make(chan []byte, 64),
		timerEvents:       make(chan timerEvent, 16),
		genaiClient:       genaiClient,
	}
}

// ─── Redis PubSub Listener ────────────────────────────────────────────────────

func (h *Hub) ListenToRedisPubSub() {
	ctx := context.Background()
	pubsub := h.rdb.PSubscribe(ctx, "events:matchmaking", "battle:msg:*", "events:battle_result")
	defer pubsub.Close()

	for msg := range pubsub.Channel() {
		h.redisEvents <- []byte(msg.Payload)
	}
}

// ─── Startup Recovery ─────────────────────────────────────────────────────────

// RehydrateActiveBattles restores hard-timeout timers for battles that were
// already in progress when this process started (e.g. after a deploy). Battle
// info lives in Redis with a 24h TTL, but the timers that eventually end a
// battle and hand it to the archiver are in-memory only — without this, a
// restart mid-battle would leave it archived never, ELO unresolved forever.
// Call this once, before Run() starts serving traffic.
func (h *Hub) RehydrateActiveBattles() {
	ctx := context.Background()
	battleIDs, err := h.rdb.SMembers(ctx, "battles:active").Result()
	if err != nil {
		fmt.Printf("[Hub] rehydrate: failed to list active battles: %v\n", err)
		return
	}

	for _, battleID := range battleIDs {
		infoKey := "battle:" + battleID + ":info"
		info, err := h.rdb.HGetAll(ctx, infoKey).Result()
		if err != nil || len(info) == 0 {
			// Stale membership with no backing info — drop it.
			h.rdb.SRem(ctx, "battles:active", battleID)
			continue
		}

		var roles MatchRoles
		if rolesJSON := info["roles"]; rolesJSON != "" {
			_ = json.Unmarshal([]byte(rolesJSON), &roles)
		}
		startedAtUnix, _ := strconv.ParseInt(info["started_at"], 10, 64)
		startedAt := time.Unix(startedAtUnix, 0)

		if _, ok := h.matches[battleID]; !ok {
			h.matches[battleID] = &Match{ID: battleID, Roles: roles}
		}
		if _, ok := h.fighters[battleID]; !ok {
			h.fighters[battleID] = make(map[*Client]bool)
		}

		remaining := BattleDuration - time.Since(startedAt)
		if remaining < 0 {
			remaining = 0
		}
		bID := battleID
		h.mu.Lock()
		h.battleTimers[bID] = time.AfterFunc(remaining, func() {
			h.timerEvents <- timerEvent{kind: evBattleTimeout, battleID: bID}
		})
		tickCtx, tickCancel := context.WithCancel(context.Background())
		h.battleTickCancels[bID] = tickCancel
		h.mu.Unlock()
		go h.runBattleTicker(tickCtx, bID, startedAt)

		fmt.Printf("[Hub] rehydrated battle %s from Redis, %.0fs remaining on hard timer\n", battleID, remaining.Seconds())
	}
}

// ─── Main Event Loop ──────────────────────────────────────────────────────────

func (h *Hub) Run() {
	for {
		select {

		// ── Register ──────────────────────────────────────────────────────────
		case client := <-h.register:
			ctx := context.Background()

			// Duplicate connection for the same user (flaky reconnect racing
			// ahead of the old socket's failure detection, multiple tabs, etc).
			// Retire the old one now — otherwise it lingers in fighters/
			// spectators with a send channel we're about to close, and
			// broadcastToBattle would panic writing to it.
			if old, exists := h.clients[client.id]; exists && old != client {
				old.closeSend()
				for battleID, sMap := range h.spectators {
					if sMap[old] {
						delete(sMap, old)
						if len(sMap) == 0 {
							delete(h.spectators, battleID)
						}
					}
				}
				if battleID, ok := h.userBattles[client.id]; ok {
					if fMap, ok := h.fighters[battleID]; ok {
						delete(fMap, old)
					}
				}
			}

			h.clients[client.id] = client
			h.rdb.SAdd(ctx, "online:users", client.id)

			// Work out which battle (if any) this connection should rejoin.
			// Three sources, most authoritative first: a pending reconnect
			// grace record, the in-memory map (a duplicate connection we just
			// retired above), and the persistent Redis mapping (the hub process
			// restarted and lost all in-memory state).
			h.mu.Lock()
			pendingBattle := h.reconnectBattle[client.id].battleID
			if pendingBattle != "" {
				if t, ok := h.reconnectTimers[client.id]; ok {
					t.Stop()
					delete(h.reconnectTimers, client.id)
				}
				delete(h.reconnectBattle, client.id)
			}
			h.mu.Unlock()

			if pendingBattle == "" {
				if bID, ok := h.userBattles[client.id]; ok {
					pendingBattle = bID
				} else if bID, err := h.rdb.Get(ctx, "user:battle:"+client.id).Result(); err == nil {
					pendingBattle = bID
				}
			}

			// Every one of those sources can go stale: a grace record whose
			// battle ended while the user was away, a userBattles entry an
			// earlier stale rejoin wrote, a user:battle key left behind when
			// archiving failed. battles:active is the single authority on
			// whether a battle is still running, so gate the rejoin on it and
			// scrub the stale pointers otherwise. Without this a user stays
			// glued to a dead battle: every reconnect replays its match_found
			// (same characters, every single time) and find_match answers
			// already_in_battle forever.
			waiting := pendingBattle != "" && h.rdb.SIsMember(ctx, "battles:active", pendingBattle).Val()
			if pendingBattle != "" && !waiting {
				fmt.Printf("[Hub] %s pointed at ended battle %s — clearing stale rejoin state\n", client.id, pendingBattle)
				delete(h.userBattles, client.id)
				h.rdb.Del(ctx, "user:battle:"+client.id)
				pendingBattle = ""
			}

			if waiting {
				// Re-add to fighters map and notify the room
				if _, ok := h.fighters[pendingBattle]; !ok {
					h.fighters[pendingBattle] = make(map[*Client]bool)
				}
				h.fighters[pendingBattle][client] = true
				h.userBattles[client.id] = pendingBattle

				reconnMsg, _ := json.Marshal(WSMessage{
					Type:     "opponent_reconnected",
					BattleID: pendingBattle,
				})
				h.broadcastToBattle(pendingBattle, reconnMsg, nil)

				// Send roles back to the reconnected fighter and restore match state in memory
				infoKey := "battle:" + pendingBattle + ":info"
				info, err := h.rdb.HGetAll(ctx, infoKey).Result()
				if err == nil {
					fighter1 := info["fighter1"]
					fighter2 := info["fighter2"]
					fighter1Alias := info["fighter1_alias"]
					fighter2Alias := info["fighter2_alias"]
					rolesJSON := info["roles"]

					var roles MatchRoles
					if rolesJSON != "" && json.Unmarshal([]byte(rolesJSON), &roles) == nil {
						match := h.matches[pendingBattle]
						if match == nil {
							match = &Match{ID: pendingBattle, Roles: roles, Player1Alias: fighter1Alias, Player2Alias: fighter2Alias}
							h.matches[pendingBattle] = match
						}
						if match.Player1 == nil || match.Player2 == nil {
							for f := range h.fighters[pendingBattle] {
								if f.id == fighter1 {
									match.Player1 = f
								} else if f.id == fighter2 {
									match.Player2 = f
								}
							}
						}

						var yourChar, oppChar Character
						if client.id == fighter1 {
							yourChar = roles.Player1
							oppChar = roles.Player2
						} else {
							yourChar = roles.Player2
							oppChar = roles.Player1
						}
						msg := MatchFoundMessage{
							Type:              "match_found",
							MatchID:           pendingBattle,
							YourCharacter:     yourChar,
							OpponentCharacter: oppChar,
							Fighter1:          fighter1,
							Fighter2:          fighter2,
							Fighter1Alias:     fighter1Alias,
							Fighter2Alias:     fighter2Alias,
						}
						msgBytes, _ := json.Marshal(msg)
						safeWrite(client.send, msgBytes)
					}
				}

				redisKey := "battle:" + pendingBattle + ":msgs"
				messages, err := h.rdb.LRange(ctx, redisKey, 0, -1).Result()
				if err == nil && len(messages) > 0 {
					// Parse messages and construct a history payload
					var history []json.RawMessage
					for _, m := range messages {
						history = append(history, json.RawMessage(m))
					}

					historyMsg, _ := json.Marshal(map[string]interface{}{
						"type":      "chat_history",
						"battle_id": pendingBattle,
						"messages":  history,
					})

					safeWrite(client.send, historyMsg)
				}
			}

		// ── Unregister ────────────────────────────────────────────────────────
		case client := <-h.unregister:
			if h.clients[client.id] != client {
				// Already superseded by a newer connection for this user (see
				// the duplicate-connection handling in register), or never
				// registered at all — nothing to clean up here.
				break
			}
			client.closeSend()
			delete(h.clients, client.id)
			h.rdb.SRem(context.Background(), "online:users", client.id)
			// Clean up queue membership (new queue schema)
			h.rdb.SRem(context.Background(), "queue:waiting", client.id)
			h.rdb.Del(context.Background(), "queue:user:"+client.id)

			// Remove from spectators (silent)
			for battleID, sMap := range h.spectators {
				if sMap[client] {
					delete(sMap, client)
					if len(sMap) == 0 {
						delete(h.spectators, battleID)
					}
					h.rdb.SRem(context.Background(), "battle:"+battleID+":spectators", client.id)
				}
			}

			// Handle fighter disconnect with reconnection window
			if battleID, inBattle := h.userBattles[client.id]; inBattle {
				delete(h.userBattles, client.id)

				if fMap, ok := h.fighters[battleID]; ok {
					delete(fMap, client)

					// Every departing fighter gets the same reconnect grace
					// window, empty room or not. A bot match only ever has one
					// Client in it, so the room goes empty the instant the
					// human's socket drops — ending the battle right there
					// would turn an ordinary page refresh into a forfeit. If
					// they really are gone, evReconnectExpired ends it and
					// charges them the loss a minute from now.
					h.mu.Lock()
					h.reconnectBattle[client.id] = pendingReconnect{battleID: battleID, since: time.Now()}
					h.reconnectTimers[client.id] = time.AfterFunc(ReconnectWindow, func() {
						h.timerEvents <- timerEvent{
							kind:     evReconnectExpired,
							battleID: battleID,
							userID:   client.id,
						}
					})
					h.mu.Unlock()

					// Only worth announcing if somebody is still there to see it.
					if len(fMap) > 0 {
						discMsg, _ := json.Marshal(map[string]interface{}{
							"type":               "opponent_disconnected",
							"battle_id":          battleID,
							"reconnect_deadline": time.Now().Add(ReconnectWindow).UnixMilli(),
						})
						h.broadcastToBattle(battleID, discMsg, nil)
					}
				}
			}

		// ── Incoming Client Messages ───────────────────────────────────────────
		case msg := <-h.incoming:
			switch msg.message.Type {

			case "find_match":
				ctx := context.Background()

				// Guard 1: Already in an active battle?
				if _, inBattle := h.userBattles[msg.client.id]; inBattle {
					resp, _ := json.Marshal(WSMessage{Type: "already_in_battle"})
					safeWrite(msg.client.send, resp)
					continue
				}

				// Guard: already in queue?
				if h.rdb.SIsMember(ctx, "queue:waiting", msg.client.id).Val() {
					resp, _ := json.Marshal(WSMessage{Type: "already_queued"})
					safeWrite(msg.client.send, resp)
					continue
				}

				// Add to queue: set membership + metadata hash.
				// The matchmaker worker (which has Postgres) fetches ELOs from DB.
				pipe := h.rdb.Pipeline()
				pipe.SAdd(ctx, "queue:waiting", msg.client.id)
				pipe.HSet(ctx, "queue:user:"+msg.client.id, "joined_at", time.Now().Unix())
				_, err := pipe.Exec(ctx)
				if err != nil {
					resp, _ := json.Marshal(WSMessage{Type: "matchmaking_failed"})
					safeWrite(msg.client.send, resp)
				}

			case "cancel_queue":
				h.rdb.SRem(context.Background(), "queue:waiting", msg.client.id)
				h.rdb.Del(context.Background(), "queue:user:"+msg.client.id)
				resp, _ := json.Marshal(WSMessage{Type: "queue_cancelled"})
				safeWrite(msg.client.send, resp)

			case "spectate":
				battleID := msg.message.BattleID
				if _, ok := h.spectators[battleID]; !ok {
					h.spectators[battleID] = make(map[*Client]bool)
				}
				h.spectators[battleID][msg.client] = true
				h.rdb.SAdd(context.Background(), "battle:"+battleID+":spectators", msg.client.id)

				ctx := context.Background()

				// Send roles to newly joined spectator
				infoKey := "battle:" + battleID + ":info"
				info, err := h.rdb.HGetAll(ctx, infoKey).Result()
				if err == nil {
					rolesJSON := info["roles"]
					var roles MatchRoles
					if rolesJSON != "" && json.Unmarshal([]byte(rolesJSON), &roles) == nil {
						msgDto := MatchFoundMessage{
							Type:              "match_found",
							MatchID:           battleID,
							YourCharacter:     roles.Player1,
							OpponentCharacter: roles.Player2,
							Fighter1:          info["fighter1"],
							Fighter2:          info["fighter2"],
							Fighter1Alias:     info["fighter1_alias"],
							Fighter2Alias:     info["fighter2_alias"],
						}
						msgBytes, _ := json.Marshal(msgDto)
						safeWrite(msg.client.send, msgBytes)
					}
				}

				// fetching the previous messages for the newly joined spectators
				redisKey := "battle:" + battleID + ":msgs"
				messages, err := h.rdb.LRange(ctx, redisKey, 0, -1).Result()

				if err == nil && len(messages) > 0 {
					var history []json.RawMessage
					for _, m := range messages {
						history = append(history, json.RawMessage(m))
					}

					historyMsg, _ := json.Marshal(map[string]interface{}{
						"type":      "chat_history",
						"battle_id": battleID,
						"messages":  history,
					})

					safeWrite(msg.client.send, historyMsg)
				}

			case "chat":
				battleID := msg.message.BattleID
				if fMap, ok := h.fighters[battleID]; !ok || !fMap[msg.client] {
					continue
				}
				// Inject authenticated sender identity — never trust client-supplied sender_id
				msg.message.SenderID = msg.client.id

				// Never trust the client-supplied display name either — swap
				// in the alias resolved once at match-creation time (see
				// Matchmaker.resolveAliases), read here purely from memory.
				if match, ok := h.matches[battleID]; ok {
					var alias string
					switch msg.client {
					case match.Player1:
						alias = match.Player1Alias
					case match.Player2:
						alias = match.Player2Alias
					}
					if alias != "" {
						var chatPayload struct {
							Content  string `json:"content"`
							Username string `json:"username"`
						}
						if json.Unmarshal(msg.message.Payload, &chatPayload) == nil {
							chatPayload.Username = alias
							if updated, marshalErr := json.Marshal(chatPayload); marshalErr == nil {
								msg.message.Payload = updated
							}
						}
					}
				}

				data, err := json.Marshal(msg.message)
				if err != nil {
					continue
				}
				redisKey := "battle:" + battleID + ":msgs"
				h.rdb.RPush(context.Background(), redisKey, data)
				h.rdb.Expire(context.Background(), redisKey, 24*time.Hour)
				h.rdb.Publish(context.Background(), "battle:msg:"+battleID, data)

				// Trigger bot response if this is a bot match
				match, exists := h.matches[battleID]
				if exists && (match.Player1 == nil || match.Player2 == nil) {
					// Schedule bot response after a short delay (e.g. random 3-8 seconds)
					delayRange := int64(BotResponseDelayMax - BotResponseDelayMin)
					responseDelay := time.Duration(rand.Int63n(delayRange)) + BotResponseDelayMin
					fmt.Printf("[Hub] Chat message received in bot match %s. Scheduling bot response in %v\n", battleID, responseDelay)
					h.triggerBotResponse(battleID, responseDelay)
				}

			case "end_battle":
				battleID := msg.message.BattleID
				if fMap, ok := h.fighters[battleID]; !ok || !fMap[msg.client] {
					continue
				}
				// A fighter deliberately quitting mid-battle is a forfeit,
				// same as walking out — the sender loses.
				h.endBattle(battleID, "battle_ended", msg.client.id)
			}

		// ── Timer Events (fired from goroutines, processed safely here) ────────
		case ev := <-h.timerEvents:
			switch ev.kind {
			case evBattleTimeout:
				// The clock ran out. Normally nobody forfeits and the judge
				// scores the transcript — but a fighter still inside their
				// grace window walked out and never came back, and the hard
				// timer beat their reconnect timer to it. Without this, quitting
				// with less than ReconnectWindow left on the clock would dodge
				// the loss. If both abandoned, the one who left first owns it.
				forfeiter := ""
				var earliest time.Time
				h.mu.Lock()
				for uid, p := range h.reconnectBattle {
					if p.battleID != ev.battleID {
						continue
					}
					if forfeiter == "" || p.since.Before(earliest) {
						forfeiter, earliest = uid, p.since
					}
				}
				h.mu.Unlock()
				h.endBattle(ev.battleID, "battle_timeout", forfeiter)
			case evReconnectExpired:
				// Grace period expired — the disconnected fighter abandoned
				// the battle and forfeits it to their opponent.
				h.mu.Lock()
				delete(h.reconnectTimers, ev.userID)
				delete(h.reconnectBattle, ev.userID)
				h.mu.Unlock()
				h.endBattle(ev.battleID, "battle_timeout", ev.userID)
			}

		// ── Redis PubSub Events ───────────────────────────────────────────────
		case payloadBytes := <-h.redisEvents:
			var base struct {
				Type string `json:"type"`
			}
			if err := json.Unmarshal(payloadBytes, &base); err != nil {
				continue
			}

			switch base.Type {
			case "match_found":
				var payload struct {
					Type          string     `json:"type"`
					BattleID      string     `json:"battle_id"`
					Fighter1      string     `json:"fighter1"`
					Fighter2      string     `json:"fighter2"`
					Fighter1Alias string     `json:"fighter1_alias"`
					Fighter2Alias string     `json:"fighter2_alias"`
					Roles         MatchRoles `json:"roles"`
				}
				if err := json.Unmarshal(payloadBytes, &payload); err != nil {
					continue
				}

				startedAt := time.Now()
				rolesBytes, _ := json.Marshal(payload.Roles)

				// Persist battle info in Redis (including roles)
				infoKey := "battle:" + payload.BattleID + ":info"
				h.rdb.HSet(context.Background(), infoKey,
					"fighter1", payload.Fighter1,
					"fighter2", payload.Fighter2,
					"fighter1_alias", payload.Fighter1Alias,
					"fighter2_alias", payload.Fighter2Alias,
					"started_at", fmt.Sprintf("%d", startedAt.Unix()),
					"roles", string(rolesBytes),
				)
				h.rdb.SAdd(context.Background(), "battles:active", payload.BattleID)
				// Persistent (survives a hub restart, unlike h.userBattles)
				// user → battle mapping, used by register to reunite a
				// reconnecting fighter with their battle.
				h.rdb.Set(context.Background(), "user:battle:"+payload.Fighter1, payload.BattleID, 24*time.Hour)
				h.rdb.Set(context.Background(), "user:battle:"+payload.Fighter2, payload.BattleID, 24*time.Hour)
				h.rdb.Expire(context.Background(), infoKey, 24*time.Hour)

				// Register fighters in the in-memory room
				if _, ok := h.fighters[payload.BattleID]; !ok {
					h.fighters[payload.BattleID] = make(map[*Client]bool)
				}

				var p1, p2 *Client
				for _, fid := range []string{payload.Fighter1, payload.Fighter2} {
					if fc, ok := h.clients[fid]; ok {
						h.fighters[payload.BattleID][fc] = true
						h.userBattles[fid] = payload.BattleID
						if fid == payload.Fighter1 {
							p1 = fc
						} else {
							p2 = fc
						}
					}
				}

				// Create the Match struct and store in hub
				match := &Match{
					ID:           payload.BattleID,
					Player1:      p1,
					Player2:      p2,
					Player1Alias: payload.Fighter1Alias,
					Player2Alias: payload.Fighter2Alias,
					Roles:        payload.Roles,
				}
				h.matches[payload.BattleID] = match

				// Send MatchFoundMessage to players via WebSocket
				// Player 1 gets roles.Player1 as YourCharacter, roles.Player2 as OpponentCharacter
				// Player 2 gets roles.Player2 as YourCharacter, roles.Player1 as OpponentCharacter
				if p1 != nil {
					msg1 := MatchFoundMessage{
						Type:              "match_found",
						MatchID:           payload.BattleID,
						YourCharacter:     payload.Roles.Player1,
						OpponentCharacter: payload.Roles.Player2,
						Fighter1:          payload.Fighter1,
						Fighter2:          payload.Fighter2,
						Fighter1Alias:     payload.Fighter1Alias,
						Fighter2Alias:     payload.Fighter2Alias,
					}
					msgBytes1, _ := json.Marshal(msg1)
					safeWrite(p1.send, msgBytes1)
				}
				if p2 != nil {
					msg2 := MatchFoundMessage{
						Type:              "match_found",
						MatchID:           payload.BattleID,
						YourCharacter:     payload.Roles.Player2,
						OpponentCharacter: payload.Roles.Player1,
						Fighter1:          payload.Fighter1,
						Fighter2:          payload.Fighter2,
						Fighter1Alias:     payload.Fighter1Alias,
						Fighter2Alias:     payload.Fighter2Alias,
					}
					msgBytes2, _ := json.Marshal(msg2)
					safeWrite(p2.send, msgBytes2)
				}

				// Start the hard battle timer (BattleDuration)
				battleID := payload.BattleID
				h.mu.Lock()
				h.battleTimers[battleID] = time.AfterFunc(BattleDuration, func() {
					h.timerEvents <- timerEvent{kind: evBattleTimeout, battleID: battleID}
				})
				// Start tick goroutine
				tickCtx, tickCancel := context.WithCancel(context.Background())
				h.battleTickCancels[battleID] = tickCancel
				h.mu.Unlock()

				go h.runBattleTicker(tickCtx, battleID, startedAt)

				// Trigger bot opening roast if this is a bot match
				isBotMatch := payload.Fighter1 == BotUserID || payload.Fighter2 == BotUserID
				fmt.Printf("[Hub] match_found received: battle=%s, fighter1=%s, fighter2=%s, isBotMatch=%v\n", payload.BattleID, payload.Fighter1, payload.Fighter2, isBotMatch)
				if isBotMatch {
					delayRange := int64(BotOpeningDelayMax - BotOpeningDelayMin)
					openingDelay := time.Duration(rand.Int63n(delayRange)) + BotOpeningDelayMin
					fmt.Printf("[Hub] Scheduling RoastBot opening roast in %v for battle %s\n", openingDelay, payload.BattleID)
					h.triggerBotResponse(payload.BattleID, openingDelay)
				}

			case "chat":
				chatMsg := WSMessage{}
				if err := json.Unmarshal(payloadBytes, &chatMsg); err != nil {
					continue
				}
				// Send to fighters — skip the original sender (they added it optimistically)
				if fMap, ok := h.fighters[chatMsg.BattleID]; ok {
					for c := range fMap {
						if c.id == chatMsg.SenderID {
							continue // skip sender to prevent duplicate
						}
						if !safeWrite(c.send, payloadBytes) {
							// Don't close/delete inline — that causes incomplete cleanup and
							// a double-close panic when unregister fires later.
							// closeSend() triggers writePump exit → conn.Close() → readPump
							// error → unregister, which does full cleanup in one place.
							c.closeSend()
						}
					}
				}
				// Send to ALL spectators (no optimistic add on their side)
				if sMap, ok := h.spectators[chatMsg.BattleID]; ok {
					for c := range sMap {
						if !safeWrite(c.send, payloadBytes) {
							c.closeSend() // same reasoning as above
						}
					}
				}

			case "battle_tick":
				// Broadcast the tick to all fighters + spectators for this battle
				var tick struct {
					Type     string `json:"type"`
					BattleID string `json:"battle_id"`
				}
				if err := json.Unmarshal(payloadBytes, &tick); err != nil {
					continue
				}
				h.broadcastToBattle(tick.BattleID, payloadBytes, nil)

			case "battle_result":
				// Archiver has decided the winner — log it and broadcast to all
				// participants so the frontend can display the result.
				var result struct {
					Type            string `json:"type"`
					BattleID        string `json:"battle_id"`
					WinnerID        string `json:"winner_id"`
					LoserID         string `json:"loser_id"`
					WinnerEloBefore int    `json:"winner_elo_before"`
					WinnerEloAfter  int    `json:"winner_elo_after"`
					LoserEloBefore  int    `json:"loser_elo_before"`
					LoserEloAfter   int    `json:"loser_elo_after"`
					EloDelta        int    `json:"elo_delta"`
				}
				if err := json.Unmarshal(payloadBytes, &result); err != nil {
					continue
				}
				// The room was already torn down by endBattle before the
				// archiver ran, so broadcastToBattle would reach nobody.
				// Deliver to the snapshot endBattle left behind instead
				// (still broadcast too, in case the battle is somehow live).
				delivered := 0
				h.broadcastToBattle(result.BattleID, payloadBytes, nil)
				if snap, ok := h.endedParticipants[result.BattleID]; ok {
					for _, uid := range snap.userIDs {
						if c, online := h.clients[uid]; online {
							if safeWrite(c.send, payloadBytes) {
								delivered++
							}
						}
					}
					delete(h.endedParticipants, result.BattleID)
				}
				fmt.Printf("[Hub] battle_result for battle %s: winner=%s loser=%s (delivered to %d client(s))\n",
					result.BattleID, result.WinnerID, result.LoserID, delivered)
			}
		}
	}
}

// ─── Battle Tick Goroutine ────────────────────────────────────────────────────

// runBattleTicker sends a battle_tick message every BattleTickInterval with
// the remaining seconds, so clients can display a server-authoritative timer.
func (h *Hub) runBattleTicker(ctx context.Context, battleID string, startedAt time.Time) {
	ticker := time.NewTicker(BattleTickInterval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case t := <-ticker.C:
			elapsed := t.Sub(startedAt)
			remaining := BattleDuration - elapsed
			if remaining <= 0 {
				return
			}
			tick, _ := json.Marshal(map[string]interface{}{
				"type":      "battle_tick",
				"battle_id": battleID,
				"remaining": int(remaining.Seconds()),
			})
			// Feed the tick through the Redis events channel so the hub goroutine
			// handles it and can safely read h.fighters / h.spectators.
			select {
			case h.redisEvents <- tick:
			default:
				// Drop tick if channel is full — non-fatal
			}
		}
	}
}

// ─── End Battle (all paths converge here) ────────────────────────────────────

// battleFighters returns the two fighter user IDs for a battle, read from the
// Redis info hash written when the match was created. Returns empty strings if
// the hash is gone (already archived and cleaned up).
func (h *Hub) battleFighters(battleID string) (string, string) {
	info, err := h.rdb.HGetAll(context.Background(), "battle:"+battleID+":info").Result()
	if err != nil {
		return "", ""
	}
	return info["fighter1"], info["fighter2"]
}

// endBattle performs the complete teardown of a battle room:
//  1. Cancels the hard timer and tick goroutine
//  2. Broadcasts the end event to all fighters + spectators
//  3. Publishes events:battle_ended for the archiver worker
//  4. Deletes all Redis keys for this battle
//  5. Removes all in-memory state
//
// forfeitedBy is the userID of a fighter who abandoned the battle — they lose
// it outright and the archiver skips the AI judge. Empty means the battle ended
// on its own terms (clock expired) and the judge decides normally.
func (h *Hub) endBattle(battleID string, reason string, forfeitedBy string) {
	// Idempotency guard — endBattle can be reached from several independent
	// paths (hard timer, reconnect-window expiry, room-empty on disconnect,
	// explicit end_battle message) that aren't mutually exclusive. Once a
	// battle has already been torn down, later calls are a no-op.
	if _, ok := h.matches[battleID]; !ok {
		return
	}

	// Stop timer + ticker (idempotent)
	h.mu.Lock()
	if t, ok := h.battleTimers[battleID]; ok {
		t.Stop()
		delete(h.battleTimers, battleID)
	}
	if cancel, ok := h.battleTickCancels[battleID]; ok {
		cancel()
		delete(h.battleTickCancels, battleID)
	}
	h.mu.Unlock()

	ctx := context.Background()

	// Clear the persistent user → battle mapping so a stale reconnect doesn't
	// pull a fighter back into a battle that's already over.
	if info, err := h.rdb.HGetAll(ctx, "battle:"+battleID+":info").Result(); err == nil {
		if f1 := info["fighter1"]; f1 != "" {
			h.rdb.Del(ctx, "user:battle:"+f1)
		}
		if f2 := info["fighter2"]; f2 != "" {
			h.rdb.Del(ctx, "user:battle:"+f2)
		}
	}

	// Drop any reconnect grace state still pointing at this battle. A fighter
	// who disconnected shortly before the battle ended would otherwise keep a
	// live reconnectBattle entry forever (nothing else ever clears it), and
	// their next connection would be dragged straight back into this dead
	// battle — replaying its match_found and blocking find_match for good.
	h.mu.Lock()
	for uid, p := range h.reconnectBattle {
		if p.battleID != battleID {
			continue
		}
		if t, ok := h.reconnectTimers[uid]; ok {
			t.Stop()
			delete(h.reconnectTimers, uid)
		}
		delete(h.reconnectBattle, uid)
	}
	h.mu.Unlock()

	// Compose the end message
	endMsg, _ := json.Marshal(map[string]interface{}{
		"type":         reason,
		"battle_id":    battleID,
		"forfeited_by": forfeitedBy,
	})

	// Notify all participants
	h.broadcastToBattle(battleID, endMsg, nil)

	// Publish for the archiver. JSON rather than a bare ID so the forfeit
	// travels with it; the archiver still accepts a bare ID for messages
	// already in flight across a deploy.
	endedEvent, _ := json.Marshal(map[string]string{
		"battle_id":    battleID,
		"reason":       reason,
		"forfeited_by": forfeitedBy,
	})
	h.rdb.Publish(ctx, "events:battle_ended", string(endedEvent))
	if forfeitedBy != "" {
		fmt.Printf("[Hub] battle %s ended (%s) — %s forfeited\n", battleID, reason, forfeitedBy)
	}
	// remove from the set
	h.rdb.SRem(ctx, "battles:active", battleID)

	// Clean Redis state
	// h.rdb.Del(ctx, "battle:"+battleID+":info") // Archiver will delete this after fetching it
	h.rdb.Del(ctx, "battle:"+battleID+":spectators")

	// Snapshot everyone still in the room BEFORE tearing it down, so the
	// archiver's battle_result (published seconds from now, after the judge
	// call + DB write) still has somewhere to be delivered. Without this the
	// verdict is broadcast into an already-deleted room and silently dropped.
	snapshot := &endedBattle{endedAt: time.Now()}
	seen := make(map[string]bool)
	for _, room := range []map[*Client]bool{h.fighters[battleID], h.spectators[battleID]} {
		for c := range room {
			if !seen[c.id] {
				seen[c.id] = true
				snapshot.userIDs = append(snapshot.userIDs, c.id)
			}
		}
	}
	if len(snapshot.userIDs) > 0 {
		h.endedParticipants[battleID] = snapshot
	}
	// Sweep snapshots whose result never came (archiver error path returns
	// early without publishing) so this map can't grow without bound.
	for id, e := range h.endedParticipants {
		if time.Since(e.endedAt) > endedBattleRetention {
			delete(h.endedParticipants, id)
		}
	}

	// Clean in-memory fighters — update userBattles
	if fMap, ok := h.fighters[battleID]; ok {
		for c := range fMap {
			delete(h.userBattles, c.id)
		}
		delete(h.fighters, battleID)
	}
	delete(h.spectators, battleID)
	delete(h.matches, battleID)
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

// broadcastToBattle sends msg to all fighters and spectators of battleID.
// If skip is non-nil, that client is excluded (used to skip the sender).
func (h *Hub) broadcastToBattle(battleID string, msg []byte, skip *Client) {
	if fMap, ok := h.fighters[battleID]; ok {
		for c := range fMap {
			if c == skip {
				continue
			}
			safeWrite(c.send, msg)
		}
	}
	if sMap, ok := h.spectators[battleID]; ok {
		for c := range sMap {
			if c == skip {
				continue
			}
			safeWrite(c.send, msg)
		}
	}
}

// safeWrite sends msg to the channel without blocking.
// Returns false if the channel is closed or full.
func safeWrite(ch chan []byte, msg []byte) bool {
	select {
	case ch <- msg:
		return true
	default:
		return false
	}
}

// triggerBotResponse schedules or generates a response from the RoastBot.
func (h *Hub) triggerBotResponse(battleID string, delay time.Duration) {
	fmt.Printf("[Bot] triggerBotResponse queued for battle %s with delay %v\n", battleID, delay)
	// We run it in a separate goroutine so it doesn't block the main event loop
	go func() {
		time.Sleep(delay)

		ctx := context.Background()
		infoKey := "battle:" + battleID + ":info"
		info, err := h.rdb.HGetAll(ctx, infoKey).Result()
		if err != nil || len(info) == 0 {
			fmt.Printf("[Bot] Failed to retrieve info for battle %s or battle not found (err: %v, info len: %d)\n", battleID, err, len(info))
			return
		}

		// Also check if battle is still in active set in Redis
		if !h.rdb.SIsMember(ctx, "battles:active", battleID).Val() {
			fmt.Printf("[Bot] Battle %s is no longer in active battles set in Redis\n", battleID)
			return
		}

		fighter1 := info["fighter1"]
		fighter2 := info["fighter2"]
		rolesJSON := info["roles"]

		var roles MatchRoles
		if err := json.Unmarshal([]byte(rolesJSON), &roles); err != nil {
			fmt.Printf("[Bot] Failed to parse roles for battle %s: %v\n", battleID, err)
			return
		}

		// Identify which fighter is the bot
		var myChar, oppChar Character
		var myID, oppID string
		if fighter1 == BotUserID {
			myChar = roles.Player1
			myID = fighter1
			oppChar = roles.Player2
			oppID = fighter2
		} else if fighter2 == BotUserID {
			myChar = roles.Player2
			myID = fighter2
			oppChar = roles.Player1
			oppID = fighter1
		} else {
			fmt.Printf("[Bot] Neither fighter in battle %s is the RoastBot. F1: %s, F2: %s\n", battleID, fighter1, fighter2)
			return
		}

		// 2. Fetch transcript from Redis
		msgsKey := "battle:" + battleID + ":msgs"
		rawMsgs, err := h.rdb.LRange(ctx, msgsKey, 0, -1).Result()
		if err != nil {
			fmt.Printf("[Bot] Failed to fetch messages from Redis for battle %s: %v\n", battleID, err)
			return
		}

		// Count bot messages to enforce safety limit
		botMsgCount := 0
		var sb strings.Builder
		for _, raw := range rawMsgs {
			var m WSMessage
			if err := json.Unmarshal([]byte(raw), &m); err == nil {
				if m.SenderID == BotUserID {
					botMsgCount++
				}
				senderName := "Opponent"
				if m.SenderID == myID {
					senderName = myChar.Name
				} else if m.SenderID == oppID {
					senderName = oppChar.Name
				}
				content := strings.TrimSpace(string(m.Payload))
				content = strings.Trim(content, "\"")
				sb.WriteString(fmt.Sprintf("%s: %s\n", senderName, content))
			}
		}

		if botMsgCount >= BotMaxMessages {
			fmt.Printf("[Bot] Safety limit reached (%d messages) for battle %s\n", BotMaxMessages, battleID)
			return
		}

		// 3. Construct prompt
		var prompt strings.Builder
		prompt.WriteString(fmt.Sprintf(
			`You are playing a real-time roast battle game.
You are roasting on behalf of the character: %q
Description: %s
Your Roast Traits to channel: %v

Your opponent is playing as the character: %q
Description: %s
Their Roast Traits (you can attack these): %v

Task:
Generate a single, short, witty, and savage roast message to send to your opponent.
Rules:
- Your response must be in-character. Channel your traits and persona.
- Keep it concise (1-2 sentences), punchy, and suited for a real-time chat room.
- Direct the roast at your opponent's character and traits.
- Respond with ONLY the roast text itself. No meta-commentary, no explanation, no quotes around the roast.

`,
			myChar.Name, myChar.Description, myChar.RoastTraits,
			oppChar.Name, oppChar.Description, oppChar.RoastTraits,
		))

		transcript := sb.String()
		if len(transcript) > 0 {
			prompt.WriteString(fmt.Sprintf("Chat transcript so far:\n%s\n\nBased on the chat history, reply to the last message and keep the battle going.", transcript))
		} else {
			prompt.WriteString("You are starting the battle! Fire the opening roast.")
		}

		// 4. Generate content from Gemini
		if h.genaiClient == nil {
			fmt.Println("[Bot] genai client is nil, cannot generate response")
			return
		}

		fmt.Printf("[Bot] Requesting Gemini generation for battle %s using model %s...\n", battleID, GeminiModel)
		result, err := h.genaiClient.Models.GenerateContent(
			ctx,
			GeminiModel,
			genai.Text(prompt.String()),
			nil,
		)
		if err != nil {
			fmt.Printf("[Bot] Gemini API error in battle %s: %v\n", battleID, err)
			return
		}

		generatedRoast := strings.TrimSpace(result.Text())
		generatedRoast = strings.Trim(generatedRoast, "\"")
		generatedRoast = strings.Trim(generatedRoast, "'")
		generatedRoast = strings.TrimSpace(generatedRoast)

		if generatedRoast == "" {
			fmt.Printf("[Bot] Gemini returned empty response for battle %s\n", battleID)
			return
		}

		// 5. Send/publish the chat message
		chatMsg := WSMessage{
			Type:      "chat",
			BattleID:  battleID,
			SenderID:  BotUserID,
			Payload:   json.RawMessage(fmt.Sprintf("%q", generatedRoast)),
			Timestamp: time.Now().UnixMilli(),
		}

		data, err := json.Marshal(chatMsg)
		if err != nil {
			fmt.Printf("[Bot] Failed to marshal bot message: %v\n", err)
			return
		}

		h.rdb.RPush(ctx, msgsKey, data)
		h.rdb.Expire(ctx, msgsKey, 24*time.Hour)
		h.rdb.Publish(ctx, "battle:msg:"+battleID, data)

		fmt.Printf("[Bot] Sent message in battle %s: %q (total bot messages: %d)\n", battleID, generatedRoast, botMsgCount+1)
	}()
}
