package auth

import (
	"crypto/sha256"
	"fmt"
	"math/rand"
	"time"
)

var adjectives = []string{"Savage", "Ghost", "Toxic", "Silent", "Hyper", "Frosty"}
var nouns = []string{"Mind", "Flame", "Wizard", "Assassin", "Burner", "Royal"}

// GenerateAlias creates the Phase 1 identity (e.g., SavageBurner_123)
func GenerateAlias() string {
	r := rand.New(rand.NewSource(time.Now().UnixNano()))
	adj := adjectives[r.Intn(len(adjectives))]
	noun := nouns[r.Intn(len(nouns))]
	num := r.Intn(900) + 100 // Ensures a 3-digit number
	
	return fmt.Sprintf("%s%s_%d", adj, noun, num)
}

// HashEmail ensures we never store plaintext emails 
func HashEmail(email string) string {
	hash := sha256.Sum256([]byte(email))
	return fmt.Sprintf("%x", hash)
}