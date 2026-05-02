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
