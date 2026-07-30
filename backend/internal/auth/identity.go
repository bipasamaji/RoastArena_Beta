package auth

import (
	"crypto/sha256"
	"fmt"
)

// HashEmail ensures we never store plaintext emails
func HashEmail(email string) string {
	hash := sha256.Sum256([]byte(email))
	return fmt.Sprintf("%x", hash)
}