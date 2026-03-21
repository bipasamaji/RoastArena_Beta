package config

import (
	"os"
	"strconv"
	"time"
)

type Config struct {
	PostgresURL string
	HTTPPort    string

	JWTSecret       string
	AccessTokenTTL  time.Duration
	RefreshTokenTTL time.Duration
	OTPTTL          time.Duration
	OTPPepper       string

	BaseURL string

	GoogleClientID     string
	GoogleClientSecret string
	GoogleRedirectURL  string

	SMTPHost     string
	SMTPPort     int
	SMTPUsername string
	SMTPPassword string
	SMTPFrom     string
}

func Load() *Config {
	return &Config{
		PostgresURL: os.Getenv("POSTGRES_URL"),
		HTTPPort:    envOrDefault("HTTP_PORT", "8080"),

		JWTSecret:       os.Getenv("JWT_SECRET"),
		AccessTokenTTL:  mustDuration("ACCESS_TOKEN_TTL", "15m"),
		RefreshTokenTTL: mustDuration("REFRESH_TOKEN_TTL", "720h"),
		OTPTTL:          mustDuration("OTP_TTL", "5m"),
		OTPPepper:       os.Getenv("OTP_PEPPER"),

		BaseURL: os.Getenv("BASE_URL"),

		GoogleClientID:     os.Getenv("GOOGLE_CLIENT_ID"),
		GoogleClientSecret: os.Getenv("GOOGLE_CLIENT_SECRET"),
		GoogleRedirectURL:  os.Getenv("GOOGLE_REDIRECT_URL"),

		SMTPHost:     os.Getenv("SMTP_HOST"),
		SMTPPort:     mustInt("SMTP_PORT", 587),
		SMTPUsername: os.Getenv("SMTP_USERNAME"),
		SMTPPassword: os.Getenv("SMTP_PASSWORD"),
		SMTPFrom:     envOrDefault("SMTP_FROM", "no-reply@example.com"),
	}
}

func mustDuration(key, fallback string) time.Duration {
	v := os.Getenv(key)
	if v == "" {
		v = fallback
	}
	d, err := time.ParseDuration(v)
	if err != nil {
		panic("invalid duration for " + key + ": " + v)
	}
	return d
}

func mustInt(key string, fallback int) int {
	v := os.Getenv(key)
	if v == "" {
		return fallback
	}
	n, err := strconv.Atoi(v)
	if err != nil {
		panic("invalid int for " + key + ": " + v)
	}
	return n
}

func envOrDefault(key, fallback string) string {
	v := os.Getenv(key)
	if v == "" {
		return fallback
	}
	return v
}
