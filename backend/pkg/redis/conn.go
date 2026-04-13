package redis

import (
	"context"
	"fmt"
	"github.com/redis/go-redis/v9"
)

// NewRedisClient creates a new Redis client instance.
func NewRedisClient(ctx context.Context, addr string, password string, db int) (*redis.Client, error) {
	rdb := redis.NewClient(&redis.Options{
		Addr:	  addr,
		Password: password, // no password set by default in local docker
		DB:		  db,		// use 0 by default
	})

	// Senior Tip: Always Ping to ensure the connection is actually working
	if err := rdb.Ping(ctx).Err(); err != nil {
		return nil, fmt.Errorf("unable to connect to redis: %w", err)
	}

	return rdb, nil
}