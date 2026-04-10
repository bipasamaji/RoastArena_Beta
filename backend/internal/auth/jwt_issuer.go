package auth

import (
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

type JWTIssuer struct {
	secret   []byte
	issuer   string
	audience string
	keyID    string
}

func NewJWTIssuer(secret, issuer, audience, keyID string) *JWTIssuer {
	return &JWTIssuer{
		secret:   []byte(secret),
		issuer:   issuer,
		audience: audience,
		keyID:    keyID,
	}
}

func (j *JWTIssuer) NewAccessToken(userID, email string, ttl time.Duration) (string, error) {
	now := time.Now()

	claims := jwt.MapClaims{
		"sub": userID,
		"iss": j.issuer,
		"aud": j.audience,
		"exp": now.Add(ttl).Unix(),
		"iat": now.Unix(),
		"nbf": now.Unix(),
		"jti": uuid.NewString(),
	}
	if email != "" {
		claims["email"] = email
	}

	t := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	if j.keyID != "" {
		t.Header["kid"] = j.keyID
	}
	return t.SignedString(j.secret)
}
