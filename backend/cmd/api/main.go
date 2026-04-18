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
	"github.com/RajThak-998/rhy/backend/internal/user"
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

	pool, err := postgres.NewPool(ctx, cfg.PostgresURL)
	if err != nil {
		log.Fatalf("postgres connection failed: %v", err)
	}
	defer pool.Close()

	repo := user.NewUserRepository(pool)
	jwtIssuer := auth.NewJWTIssuer(
				cfg.JWTSecret,
				cfg.JWTIssuer,
				cfg.JWTAudience,
				cfg.JWTKeyID,
)
	mailer := auth.NewSMTPMailer(
		cfg.SMTPHost,
		cfg.SMTPPort,
		cfg.SMTPUsername,
		cfg.SMTPPassword,
		cfg.SMTPFrom,
	)

	svc := auth.NewService(
		repo,
		mailer,
		jwtIssuer,
		cfg.OTPTTL,
		cfg.AccessTokenTTL,
		cfg.RefreshTokenTTL,
		cfg.OTPPepper,
	)

	googleOAuth := auth.NewGoogleOAuth(
		cfg.GoogleClientID,
		cfg.GoogleClientSecret,
		cfg.GoogleRedirectURL,
	)

	h := auth.NewHandler(svc, googleOAuth)
	mux := http.NewServeMux()
	h.Register(mux)

	rdb, _ := redis.NewRedisClient(ctx, "addr", "password", 0)

	arena := realtime.NewHub(func(token string) (string, error){
		return jwtIssuer.ValidateAccessToken(token);
	}, rdb		)

	go arena.Run()
	go arena.ListenToRedisPubSub()
	
	mm := realtime.NewMatchmaker(rdb)
	go mm.Run()
	mux.HandleFunc("/ws", arena.ServeWS)


	srv := &http.Server{
		Addr:              ":" + cfg.HTTPPort,
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		log.Printf("api listening on :%s", cfg.HTTPPort)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("server error: %v", err)
		}
	}()

	<-ctx.Done()

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Printf("graceful shutdown failed: %v", err)
	}



	

	
}
