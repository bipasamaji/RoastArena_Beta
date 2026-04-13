package user

import (
	"time"

	"github.com/google/uuid"
)

type User struct {
    ID  uuid.UUID
    EmailHash   string
    Alias   string
    Elo int
    Wins    int
    Losses  int
    TotalBattles    int
    WinStreak   int
    CreatedAt   time.Time
    LastActive  *time.Time
    BannedAt    *time.Time
    ShadowBan   bool
    Title   string
    Verified    bool
}