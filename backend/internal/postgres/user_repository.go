package postgres

import (
	"context"
	"errors"
	"github.com/RajThak-998/rhy/backend/internal/user"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)


var ErrUserNotFound = errors.New("user not found")

type UserRepository struct {
	pool *pgxpool.Pool
}

func NewUserRepository(pool *pgxpool.Pool) *UserRepository {
	return &UserRepository{pool:pool}
}

func (r *UserRepository) CreateUser(ctx context.Context, u *user.User) error {
	const q = `INSERT INTO users (email, password_hash, username, verified)
				VALUES ($1, $2, $3, $4)
				RETURNING id, created_at
			`

	return r.pool.QueryRow(
        ctx,
        q,
        u.Email,
        u.PasswordHash,
        u.Username,
        u.Verified,
    ).Scan(&u.ID, &u.CreatedAt)
}

func (r *UserRepository) GetUserByEmail(ctx context.Context, email string) (*user.User, error) {
	const q = `SELECT id, email, password_hash, username, verified, created_at FROM users WHERE email = $1`
	var u user.User
	err := r.pool.QueryRow(ctx, q, email).Scan(
		&u.ID,
		&u.Email,
		&u.PasswordHash,
		&u.Username,
		&u.Verified,
		&u.CreatedAt,
	)

	if err!=nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}

	return &u, nil
	
}

func (r *UserRepository) GetUserByID(ctx context.Context, id string) (*user.User, error) {
	const q = `SELECT id, email, password_hash, username, verified, created_at FROM users WHERE id = $1`

	var u user.User
	err:= r.pool.QueryRow(ctx, q, id).Scan(
		&u.ID,
		&u.Email,
		&u.PasswordHash,
		&u.Username,
		&u.Verified,
		&u.CreatedAt,
	)

	if err!=nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}

	return &u, nil
}