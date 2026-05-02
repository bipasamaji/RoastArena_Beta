package main

import (
	"context"
	"log"
	"os/signal"
	"syscall"

	"github.com/RajThak-998/rhy/backend/internal/config"
	"github.com/RajThak-998/rhy/backend/internal/realtime"
	"github.com/RajThak-998/rhy/backend/pkg/postgres"
	"github.com/RajThak-998/rhy/backend/pkg/redis"
	"github.com/joho/godotenv"
)

func main() {
	err := godotenv.Load()
	if err != nil {
		log.Println("No .env file found")
	}

	cfg := config.Load()

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	// 1. Initialize Postgres (Phase 7 - Archiver will need this to save messages)
	pool, err := postgres.NewPool(ctx, cfg.PostgresURL)
	if err != nil {
		log.Fatalf("postgres connection failed: %v", err)
	}
	defer pool.Close()

	// 2. Initialize Redis
	rdb, err := redis.NewRedisClient(ctx, cfg.RedisAddr, cfg.RedisPassword, 0)
	if err != nil {
		log.Fatalf("redis connection failed: %v", err)
	}

	log.Println("Starting background workers...")

	// 3. Start Matchmaker
	mm := realtime.NewMatchmaker(rdb)
	go mm.Run()

	// 4. Start Archiver
	archiver := realtime.NewArchiver(rdb, pool)
	go archiver.Run()

	// This is the answer to your question:
	// We block the main thread waiting for an OS interrupt signal (CTRL+C).
	// Since there is no http.Server, this `<-ctx.Done()` keeps the application
	// running while your goroutines execute in the background!
	<-ctx.Done()
	log.Println("shutting down workers...")
}
