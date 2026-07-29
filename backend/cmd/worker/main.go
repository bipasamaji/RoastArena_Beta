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

	// 1. PostgreSQL
	pool, err := postgres.NewPool(ctx, cfg.PostgresURL)
	if err != nil {
		log.Fatalf("postgres connection failed: %v", err)
	}
	defer pool.Close()

	// 2. Redis
	rdb, err := redis.NewRedisClient(ctx, cfg.RedisAddr, cfg.RedisPassword, 0)
	if err != nil {
		log.Fatalf("redis connection failed: %v", err)
	}

	// NOTE: run exactly one replica of this process. The matchmaker and
	// archiver coordinate purely via Redis Pub/Sub (fan-out to every
	// subscriber, not a competing-consumer queue) and unguarded queue reads.
	// A second replica would race the first: both archivers can read a
	// battle's info before either deletes it and double-apply the ELO
	// update, and both matchmakers can match the same queued user with two
	// different opponents in the same tick. Scaling this out needs a real
	// queue (e.g. Redis Streams + consumer group) or a leader lock first.
	log.Println("Starting background workers...")

	// 3. Judge Service (Gemini)
	judge, err := realtime.NewJudgeService(ctx)
	if err != nil {
		log.Fatalf("failed to create judge service: %v", err)
	}
	log.Println("[Judge] Gemini judge service initialized")

	// 4. Matchmaker (needs Postgres to batch-fetch real ELOs each tick)
	mm := realtime.NewMatchmaker(rdb, pool)
	go mm.Run()

	// 5. Archiver (with judge wired in)
	archiver := realtime.NewArchiver(rdb, pool, judge)
	go archiver.Run()

	<-ctx.Done()
	log.Println("shutting down workers...")
}
