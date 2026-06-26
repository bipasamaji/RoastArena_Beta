package realtime

import "time"

// ─── Bot Tuning Constants ─────────────────────────────────────────────────────

// BotUserID is the well-known UUID of the RoastBot system user in Postgres.
// It MUST match the UUID in migrations/004_bot_user.sql.
const BotUserID = "00000000-0000-4000-8000-000000000001"

// BotAlias is the display name sent in bot chat messages.
const BotAlias = "RoastBot"

// BotWaitSeconds is how long a solo queued user waits for a human opponent
// before the matchmaker falls back to a bot match.
const BotWaitSeconds float64 = 15

// BotMaxMessages is the safety cap on how many messages the bot sends per battle.
// Prevents runaway Gemini costs if a battle goes long.
const BotMaxMessages = 12

// Bot message timing — random delays within these bounds simulate human typing.
const (
	BotOpeningDelayMin  = 2 * time.Second // delay before first unprompted roast
	BotOpeningDelayMax  = 5 * time.Second
	BotResponseDelayMin = 3 * time.Second // delay before responding to human
	BotResponseDelayMax = 8 * time.Second
)

// GeminiModel is the model used for both judging and bot generation.
// Kept as a single constant so it's easy to swap models project-wide.
const GeminiModel = "gemini-3-flash-preview"

