package postgres

import (
	"context"
	"github.com/RajThak-998/rhy/backend/internal/config"
	"github.com/jackc/pgx/v5/pgxpool"
)

func NewPool(ctx context.Context, cfg *config.Config) (*pgxpool.Pool, error) {
	return pgxpool.New(ctx, cfg.PostgresURL)
}
