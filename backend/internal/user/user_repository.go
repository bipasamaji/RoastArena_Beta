package user

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"math/rand"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

var ErrUserNotFound = errors.New("user not found")
var ErrOTPAlreadyConsumed = errors.New("otp already consumed")

var aliasAdjectives = []string{"Savage", "Ghost", "Toxic", "Silent", "Hyper", "Frosty"}
var aliasNouns = []string{"Mind", "Flame", "Wizard", "Assassin", "Burner", "Royal"}

// GenerateAlias creates a default account alias (e.g. "SavageBurner_123")
// assigned at signup, before a user has picked anything themselves.
func GenerateAlias() string {
	r := rand.New(rand.NewSource(time.Now().UnixNano()))
	adj := aliasAdjectives[r.Intn(len(aliasAdjectives))]
	noun := aliasNouns[r.Intn(len(aliasNouns))]
	num := r.Intn(900) + 100 // 3-digit suffix
	return fmt.Sprintf("%s%s_%d", adj, noun, num)
}

type UserRepository struct {
	pool *pgxpool.Pool
}

func NewUserRepository(pool *pgxpool.Pool) *UserRepository {
	return &UserRepository{pool: pool}
}

func (r *UserRepository) CreateUser(ctx context.Context, u *User) error {
	const q = "INSERT INTO users (email_hash, alias, verified) VALUES ($1, $2, $3) RETURNING id, created_at"
	return r.pool.QueryRow(
		ctx,
		q,
		u.EmailHash,
		u.Alias,
		u.Verified,
	).Scan(&u.ID, &u.CreatedAt)
}

func (r *UserRepository) GetUserByEmail(ctx context.Context, emailHash string) (*User, error) {
	const q = "SELECT id, email_hash, alias, verified, created_at FROM users WHERE email_hash = $1"

	var u User
	err := r.pool.QueryRow(ctx, q, emailHash).Scan(
		&u.ID,
		&u.EmailHash,
		&u.Alias,
		&u.Verified,
		&u.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}

	return &u, nil
}

func (r *UserRepository) GetUserByID(ctx context.Context, id string) (*User, error) {
	const q = "SELECT id, email_hash, alias, verified, created_at FROM users WHERE id = $1"

	var u User
	err := r.pool.QueryRow(ctx, q, id).Scan(
		&u.ID,
		&u.EmailHash,
		&u.Alias,
		&u.Verified,
		&u.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}

	return &u, nil
}

// GetUserProfile returns the full stats profile for the dashboard.
func (r *UserRepository) GetUserProfile(ctx context.Context, id string) (*User, error) {
	const q = `SELECT id, email_hash, alias, elo, wins, losses, total_battles,
		win_streak, created_at, last_active, banned_at, shadow_ban, title, verified
		FROM users WHERE id = $1`

	var u User
	err := r.pool.QueryRow(ctx, q, id).Scan(
		&u.ID, &u.EmailHash, &u.Alias, &u.Elo, &u.Wins, &u.Losses,
		&u.TotalBattles, &u.WinStreak, &u.CreatedAt, &u.LastActive,
		&u.BannedAt, &u.ShadowBan, &u.Title, &u.Verified,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}
	return &u, nil
}

// GetLeaderboard returns top N users sorted by elo descending (non-banned).
func (r *UserRepository) GetLeaderboard(ctx context.Context, limit int) ([]*User, error) {
	const q = `SELECT id, alias, elo, wins, losses, total_battles, win_streak, title
		FROM users WHERE banned_at IS NULL ORDER BY elo DESC LIMIT $1`

	rows, err := r.pool.Query(ctx, q, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var users []*User
	for rows.Next() {
		var u User
		if err := rows.Scan(
			&u.ID, &u.Alias, &u.Elo, &u.Wins, &u.Losses,
			&u.TotalBattles, &u.WinStreak, &u.Title,
		); err != nil {
			return nil, err
		}
		users = append(users, &u)
	}
	return users, rows.Err()
}



type OTPChallenge struct {
	ID         string
	EmailHash  string
	OTPHash    string
	Purpose    string
	Attempts   int
	ExpiresAt  time.Time
	ConsumedAt *time.Time
	CreatedAt  time.Time
}

func (r *UserRepository) CreateOTPChallenge(
	ctx context.Context,
	emailHash, otpHash string,
	expiresAt time.Time,
) error {
	const q = "INSERT INTO email_otp_challenges (email_hash, otp_hash, purpose, expires_at) VALUES ($1, $2, 'login', $3)"
	_, err := r.pool.Exec(ctx, q, emailHash, otpHash, expiresAt)
	return err
}

func (r *UserRepository) GetLatestActiveOTPChallenge(ctx context.Context, emailHash string) (*OTPChallenge, error) {
	const q = "SELECT id, email_hash, otp_hash, purpose, attempts, expires_at, consumed_at, created_at FROM email_otp_challenges WHERE email_hash = $1 AND consumed_at IS NULL AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1"

	var c OTPChallenge
	err := r.pool.QueryRow(ctx, q, emailHash).Scan(
		&c.ID, &c.EmailHash, &c.OTPHash, &c.Purpose, &c.Attempts, &c.ExpiresAt, &c.ConsumedAt, &c.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}
	return &c, nil
}

func (r *UserRepository) IncrementOTPAttempts(ctx context.Context, id string) error {
	_, err := r.pool.Exec(ctx, "UPDATE email_otp_challenges SET attempts = attempts + 1 WHERE id = $1", id)
	return err
}

func (r *UserRepository) ConsumeOTPChallenge(ctx context.Context, id string) error {
	tag, err := r.pool.Exec(
		ctx,
		"UPDATE email_otp_challenges SET consumed_at = NOW() WHERE id = $1 AND consumed_at IS NULL",
		id,
	)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrOTPAlreadyConsumed
	}
	return nil
}

func (r *UserRepository) GetOrCreateUserByEmail(ctx context.Context, emailHash string) (*User, error) {
	const q = `
INSERT INTO users (email_hash, alias, verified)
VALUES ($1, $2, TRUE)
ON CONFLICT (email_hash) DO UPDATE SET email_hash = EXCLUDED.email_hash
RETURNING id, email_hash, alias, verified, created_at
`
	var u User
	alias := GenerateAlias()

	err := r.pool.QueryRow(ctx, q, emailHash, alias).Scan(
		&u.ID, &u.EmailHash, &u.Alias, &u.Verified, &u.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &u, nil
}

func (r *UserRepository) UpsertOAuthIdentity(
	ctx context.Context,
	userID, provider, providerUserID, providerEmailHash string,
) error {
	const q = "INSERT INTO oauth_identities (user_id, provider, provider_user_id, provider_email_hash) VALUES ($1, $2, $3, $4) ON CONFLICT (provider, provider_user_id) DO UPDATE SET provider_email_hash = EXCLUDED.provider_email_hash"
	_, err := r.pool.Exec(ctx, q, userID, provider, providerUserID, providerEmailHash)
	return err
}

func (r *UserRepository) GetUserByOAuthIdentity(
	ctx context.Context,
	provider, providerUserID string,
) (*User, error) {
	const q = "SELECT u.id, u.email_hash, u.alias, u.verified, u.created_at FROM oauth_identities oi JOIN users u ON u.id = oi.user_id WHERE oi.provider = $1 AND oi.provider_user_id = $2"

	var u User
	err := r.pool.QueryRow(ctx, q, provider, providerUserID).Scan(
		&u.ID, &u.EmailHash, &u.Alias, &u.Verified, &u.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}
	return &u, nil
}

func hashToken(raw string) string {
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])
}

func (r *UserRepository) CreateSession(ctx context.Context, userID, refreshTokenRaw, userAgent, ip string, expiresAt time.Time) error {
	const q = "INSERT INTO auth_sessions (user_id, refresh_token_hash, expires_at, user_agent, ip) VALUES ($1, $2, $3, $4, $5)"
	_, err := r.pool.Exec(ctx, q, userID, hashToken(refreshTokenRaw), expiresAt, userAgent, ip)
	return err
}

func (r *UserRepository) RevokeSessionByRefreshToken(ctx context.Context, refreshTokenRaw string) error {
	const q = "UPDATE auth_sessions SET revoked_at = NOW() WHERE refresh_token_hash = $1 AND revoked_at IS NULL"
	_, err := r.pool.Exec(ctx, q, hashToken(refreshTokenRaw))
	return err
}

func (r *UserRepository) GetSessionUserID(ctx context.Context, refreshTokenRaw string) (string, error) {
	const q = "SELECT user_id FROM auth_sessions WHERE refresh_token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1"

	var userID string
	err := r.pool.QueryRow(ctx, q, hashToken(refreshTokenRaw)).Scan(&userID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return "", ErrUserNotFound
		}
		return "", err
	}
	return userID, nil
}

func (r *UserRepository) RotateSession(
	ctx context.Context,
	oldRefreshTokenRaw, newRefreshTokenRaw, userAgent, ip string,
	expiresAt time.Time,
) (string, error) {
	const q = "WITH revoked AS (UPDATE auth_sessions SET revoked_at = NOW() WHERE refresh_token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW() RETURNING user_id) INSERT INTO auth_sessions (user_id, refresh_token_hash, expires_at, user_agent, ip) SELECT user_id, $2, $3, $4, $5 FROM revoked RETURNING user_id"

	var userID string
	err := r.pool.QueryRow(
		ctx,
		q,
		hashToken(oldRefreshTokenRaw),
		hashToken(newRefreshTokenRaw),
		expiresAt,
		userAgent,
		ip,
	).Scan(&userID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return "", ErrUserNotFound
		}
		return "", err
	}

	return userID, nil
}

// GetElos fetches the current ELO for two users in a single query.
// Used by the Archiver to snapshot ELOs before updating them.
func (r *UserRepository) GetElos(ctx context.Context, id1, id2 string) (elo1, elo2 int, err error) {
	const q = `SELECT id, elo FROM users WHERE id = ANY($1::uuid[])`
	rows, err := r.pool.Query(ctx, q, []string{id1, id2})
	if err != nil {
		return 0, 0, err
	}
	defer rows.Close()

	eloMap := make(map[string]int)
	for rows.Next() {
		var id string
		var elo int
		if err := rows.Scan(&id, &elo); err != nil {
			return 0, 0, err
		}
		eloMap[id] = elo
	}
	return eloMap[id1], eloMap[id2], rows.Err()
}

// aliasCacheTTL is how long a resolved alias is cached in Redis before a
// fresh Postgres lookup is allowed. There's no alias-editing endpoint today,
// so aliases are effectively immutable — this just bounds staleness for
// whenever that changes.
const aliasCacheTTL = 1 * time.Hour

func aliasCacheKey(id string) string { return "user:alias:" + id }

// GetAliasesCached resolves both users' aliases, checking Redis first and
// only falling back to a single batched Postgres query for whichever IDs
// missed cache. Mirrors GetElos' batching shape, but with a cache layer in
// front since aliases (unlike ELO) don't change per-battle.
func (r *UserRepository) GetAliasesCached(ctx context.Context, rdb *redis.Client, id1, id2 string) (alias1, alias2 string, err error) {
	aliases := make(map[string]string, 2)
	var misses []string

	for _, id := range []string{id1, id2} {
		if cached, cacheErr := rdb.Get(ctx, aliasCacheKey(id)).Result(); cacheErr == nil && cached != "" {
			aliases[id] = cached
		} else {
			misses = append(misses, id)
		}
	}

	if len(misses) > 0 {
		const q = `SELECT id, alias FROM users WHERE id = ANY($1::uuid[])`
		rows, queryErr := r.pool.Query(ctx, q, misses)
		if queryErr != nil {
			return "", "", queryErr
		}
		for rows.Next() {
			var id, alias string
			if scanErr := rows.Scan(&id, &alias); scanErr != nil {
				rows.Close()
				return "", "", scanErr
			}
			aliases[id] = alias
			rdb.Set(ctx, aliasCacheKey(id), alias, aliasCacheTTL)
		}
		rows.Close()
		if err := rows.Err(); err != nil {
			return "", "", err
		}
	}

	return aliases[id1], aliases[id2], nil
}