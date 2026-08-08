package auth

import (
	"time"
)

type TokenIssuer interface {
	NewAccessToken(userID, email string, ttl time.Duration) (string, error)
}
