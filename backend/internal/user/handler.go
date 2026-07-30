package user

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"
)

// TokenValidator extracts a userID from a JWT string.
type TokenValidator func(token string) (userID string, err error)

// Handler serves the user-facing REST API endpoints.
type Handler struct {
	repo      *UserRepository
	validator TokenValidator
	rdb       *redis.Client
	corsOrigin string // e.g. "http://localhost:5173"
}

func NewHandler(repo *UserRepository, validator TokenValidator, rdb *redis.Client, corsOrigin string) *Handler {
	return &Handler{repo: repo, validator: validator, rdb: rdb, corsOrigin: corsOrigin}
}

// Register wires all routes onto mux.
func (h *Handler) Register(mux *http.ServeMux) {
	mux.HandleFunc("/api/me", h.cors(h.auth(h.me)))
	mux.HandleFunc("/api/leaderboard", h.cors(h.leaderboard))
	mux.HandleFunc("/api/battles/live", h.cors(h.liveBattles))
	mux.HandleFunc("/api/stats", h.cors(h.stats))
}

// ─── Middleware ───────────────────────────────────────────────────────────────

// cors reflects the exact request Origin (when it matches the configured allowed
// origin). Required because credentials:include forbids wildcard Allow-Origin.
func (h *Handler) cors(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		allowed := h.corsOrigin
		if allowed == "" {
			allowed = origin // dev fallback
		}
		if origin != "" {
			w.Header().Set("Access-Control-Allow-Origin", allowed)
			w.Header().Set("Access-Control-Allow-Credentials", "true")
			w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next(w, r)
	}
}

func (h *Handler) auth(next func(w http.ResponseWriter, r *http.Request, userID string)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		token := bearerToken(r)
		if token == "" {
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			return
		}
		userID, err := h.validator(token)
		if err != nil {
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			return
		}
		next(w, r, userID)
	}
}

func bearerToken(r *http.Request) string {
	h := r.Header.Get("Authorization")
	if strings.HasPrefix(h, "Bearer ") {
		return strings.TrimPrefix(h, "Bearer ")
	}
	return r.URL.Query().Get("token")
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

func writeJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(v)
}

// ─── Handlers ─────────────────────────────────────────────────────────────────

// GET /api/me  — returns the authenticated user's full profile.
func (h *Handler) me(w http.ResponseWriter, r *http.Request, userID string) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	u, err := h.repo.GetUserProfile(r.Context(), userID)
	if err != nil {
		if errors.Is(err, ErrUserNotFound) {
			http.Error(w, "user not found", http.StatusNotFound)
			return
		}
		http.Error(w, "internal error", http.StatusInternalServerError)
		return
	}

	type response struct {
		ID           string     `json:"id"`
		Alias        string     `json:"alias"`
		Elo          int        `json:"elo"`
		Wins         int        `json:"wins"`
		Losses       int        `json:"losses"`
		TotalBattles int        `json:"total_battles"`
		WinStreak    int        `json:"win_streak"`
		Title        string     `json:"title"`
		Verified     bool       `json:"verified"`
		CreatedAt    time.Time  `json:"created_at"`
		LastActive   *time.Time `json:"last_active"`
	}

	writeJSON(w, response{
		ID:           u.ID.String(),
		Alias:        u.Alias,
		Elo:          u.Elo,
		Wins:         u.Wins,
		Losses:       u.Losses,
		TotalBattles: u.TotalBattles,
		WinStreak:    u.WinStreak,
		Title:        u.Title,
		Verified:     u.Verified,
		CreatedAt:    u.CreatedAt,
		LastActive:   u.LastActive,
	})
}

// GET /api/leaderboard?limit=50  — returns top players sorted by elo.
func (h *Handler) leaderboard(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	limit := 50
	if l := r.URL.Query().Get("limit"); l != "" {
		if n, err := strconv.Atoi(l); err == nil && n > 0 && n <= 200 {
			limit = n
		}
	}

	users, err := h.repo.GetLeaderboard(r.Context(), limit)
	if err != nil {
		http.Error(w, "internal error", http.StatusInternalServerError)
		return
	}

	type entry struct {
		Rank         int    `json:"rank"`
		ID           string `json:"id"`
		Alias        string `json:"alias"`
		Elo          int    `json:"elo"`
		Wins         int    `json:"wins"`
		Losses       int    `json:"losses"`
		TotalBattles int    `json:"total_battles"`
		WinStreak    int    `json:"win_streak"`
		Title        string `json:"title"`
	}

	entries := make([]entry, 0, len(users))
	for i, u := range users {
		entries = append(entries, entry{
			Rank:         i + 1,
			ID:           u.ID.String(),
			Alias:        u.Alias,
			Elo:          u.Elo,
			Wins:         u.Wins,
			Losses:       u.Losses,
			TotalBattles: u.TotalBattles,
			WinStreak:    u.WinStreak,
			Title:        u.Title,
		})
	}

	writeJSON(w, map[string]any{"leaderboard": entries})
}

// GET /api/battles/live  — returns currently active battles from Redis.
func (h *Handler) liveBattles(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	ctx := r.Context()

	// Active battles are stored as hash keys "battle:<id>:info" in Redis.
	battleIDs, err := h.rdb.SMembers(ctx, "battles:active").Result()
	if err != nil {
		writeJSON(w, map[string]any{"battles": []any{}})
		return
	}

	type liveBattle struct {
		BattleID      string `json:"battle_id"`
		Fighter1      string `json:"fighter1"`
		Fighter2      string `json:"fighter2"`
		Fighter1Alias string `json:"fighter1_alias"`
		Fighter2Alias string `json:"fighter2_alias"`
		StartedAt     string `json:"started_at"`
		Spectators    int64  `json:"spectators"`
	}

	battles := make([]liveBattle, 0, len(battleIDs))
	for _, battleID := range battleIDs {
		infoKey := "battle:" + battleID + ":info"
		fields, err := h.rdb.HGetAll(ctx, infoKey).Result()
		if err != nil {
			continue
		}
		// Parse spectator count from separate key
		// battleID := extractBattleID(key)
		specCount, _ := h.rdb.SCard(ctx, "battle:"+battleID+":spectators").Result()

		battles = append(battles, liveBattle{
			BattleID:      battleID,
			Fighter1:      fields["fighter1"],
			Fighter2:      fields["fighter2"],
			Fighter1Alias: fields["fighter1_alias"],
			Fighter2Alias: fields["fighter2_alias"],
			StartedAt:     fields["started_at"],
			Spectators:    specCount,
		})
	}

	writeJSON(w, map[string]any{"battles": battles, "total": len(battles)})
}

// GET /api/stats  — returns online users count + live battle count.
func (h *Handler) stats(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	ctx := r.Context()

	// Count connected WebSocket clients via Redis key set by the hub
	onlineCount, _ := h.rdb.SCard(ctx, "online:users").Result()

	// Count active battles
	battleIDs, _ := h.rdb.SMembers(ctx, "battles:active").Result()
	liveBattleCount := len(battleIDs)

	// Count total spectators across all battles
	var totalSpectators int64
	for _, battleID := range battleIDs {
		n, _ := h.rdb.SCard(ctx, "battle:"+battleID+":spectators").Result()
		totalSpectators += n
	}

	writeJSON(w, map[string]any{
		"online_users":      onlineCount,
		"live_battles":      liveBattleCount,
		"total_spectators":  totalSpectators,
	})
}

