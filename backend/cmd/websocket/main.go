package main

import (
	"context"
	"log"
	"net/http"
	"os/signal"
	"syscall"
	"time"

	"github.com/RajThak-998/rhy/backend/internal/auth"
	"github.com/RajThak-998/rhy/backend/internal/config"
	"github.com/RajThak-998/rhy/backend/internal/realtime"
	"github.com/RajThak-998/rhy/backend/pkg/redis"
	"github.com/joho/godotenv"
)

func main() {
	err := godotenv.Load()
	if err != nil {
		log.Println("No .env file found")
	}

	cfg := config.Load()

	if cfg.GeminiAPIKey == "" {
		log.Println("=====================================================================")
		log.Println("WARNING: GEMINI_API_KEY is not set.")
		log.Println("RoastBot will never respond in bot matches (the cold-start fallback")
		log.Println("for users with no human opponent available) — those matches will")
		log.Println("silently sit with a bot that says nothing. Human vs human is unaffected.")
		log.Println("=====================================================================")
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	jwtIssuer := auth.NewJWTIssuer(
		cfg.JWTSecret,
		cfg.JWTIssuer,
		cfg.JWTAudience,
		cfg.JWTKeyID,
	)

	rdb, err := redis.NewRedisClient(ctx, cfg.RedisAddr, cfg.RedisPassword, 0)
	if err != nil {
		log.Fatalf("redis connection failed: %v", err)
	}

	arena := realtime.NewHub(func(token string) (string, error) {
		return jwtIssuer.ValidateAccessToken(token)
	}, rdb)

	// Restore hard-timeout timers for any battles that were already in
	// progress before this process started (e.g. a deploy mid-battle) —
	// without this they'd never time out, never get archived, and ELO would
	// never resolve for those matches.
	arena.RehydrateActiveBattles()

	go arena.Run()
	go arena.ListenToRedisPubSub()

	mux := http.NewServeMux()
	mux.HandleFunc("/ws", arena.ServeWS)

	srv := &http.Server{
		Addr:              ":8081", // Typically WS uses a different port in local dev if running alongside API
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		log.Printf("websocket gateway listening on :8081")
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("server error: %v", err)
		}
	}()

	// Wait for an interrupt signal
	<-ctx.Done()
	log.Println("shutting down websocket gateway...")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Printf("graceful shutdown failed: %v", err)
	}
}
