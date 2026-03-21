package auth

import (
	"context"
	"time"
)

type Mailer interface {
	SendOTP(ctx context.Context, email, otp string) error
}

type TokenIssuer interface {
	NewAccessToken(userID, email string, ttl time.Duration) (string, error)
}
