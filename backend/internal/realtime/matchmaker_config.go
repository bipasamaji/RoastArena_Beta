package realtime

import "time"

// ─── Matchmaker Tuning Constants ──────────────────────────────────────────────
//
// These mirror the approach used by chess.com's bullet/blitz queues:
//   • Start with a tight ELO window so quality matches are preferred.
//   • Expand the window linearly over time so no one waits forever.
//   • After MaxWaitSeconds the user is matched with literally anyone.
const (
	// MatchmakerTickInterval is how often the matchmaker scans the queue.
	MatchmakerTickInterval = 1 * time.Second

	// InitialEloRange is the ±ELO band searched immediately on queue join.
	InitialEloRange float64 = 50

	// EloExpandPerSec is how many ELO points the search window grows each second during the expansion stage.
	EloExpandPerSec float64 = 100

	// MaxEloRange is the ceiling of the expanding window.
	MaxEloRange float64 = 1000

	// MaxWaitSeconds is the hard deadline after which the user is matched
	// with the closest available opponent regardless of ELO distance (forced human match).
	MaxWaitSeconds float64 = 20

	// DefaultElo is used when a user's ELO cannot be fetched from Postgres.
	DefaultElo = 100
)
