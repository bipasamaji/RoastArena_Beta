package realtime

import (
	"context"
	"encoding/json"
	"fmt"
	"math/rand"
	"os"
	"strings"

	"google.golang.org/genai"
)

// JudgeService uses Gemini to decide the winner of a roast battle.
type JudgeService struct {
	client *genai.Client
}

// NewJudgeService creates a JudgeService. It reads GEMINI_API_KEY from the
// environment automatically (as per the genai SDK contract).
func NewJudgeService(ctx context.Context) (*JudgeService, error) {
	// The genai client reads GEMINI_API_KEY automatically.
	// We set the env var explicitly here in case it was passed in via config
	// and not already in the process environment at startup.
	_ = os.Getenv("GEMINI_API_KEY") // already loaded by godotenv in main

	client, err := genai.NewClient(ctx, nil)
	if err != nil {
		return nil, fmt.Errorf("judge: failed to create genai client: %w", err)
	}
	return &JudgeService{client: client}, nil
}

// Decide analyses the battle transcript and returns the winner's userID.
// If Gemini is unavailable or returns garbage, it falls back to a fair coin flip
// so every battle always resolves cleanly.
func (j *JudgeService) Decide(
	ctx context.Context,
	fighter1, fighter2 string,
	roles MatchRoles,
	messages []WSMessage,
) (string, error) {

	// Build a readable transcript
	var sb strings.Builder
	for _, m := range messages {
		content := strings.TrimSpace(string(m.Payload))
		// Strip surrounding JSON string quotes if present
		content = strings.Trim(content, "\"")
		
		var charSuffix string
		label := "Fighter2"
		if m.SenderID == fighter1 {
			label = "Fighter1"
			if roles.Player1.Name != "" {
				charSuffix = " [" + roles.Player1.Name + "]"
			}
		} else {
			if roles.Player2.Name != "" {
				charSuffix = " [" + roles.Player2.Name + "]"
			}
		}
		sb.WriteString(fmt.Sprintf("%s%s (%s): %s\n", label, charSuffix, m.SenderID, content))
	}

	transcript := sb.String()
	if transcript == "" {
		winner := coinFlip(fighter1, fighter2)
		fmt.Printf("[Judge] No messages — coin flip → winner: %s\n", winner)
		return winner, nil
	}

	var rolesContext string
	if roles.Player1.Name != "" && roles.Player2.Name != "" {
		rolesContext = fmt.Sprintf(
			`Fighter1 (ID: %s) is roasting on behalf of the character: %q (%s)
Fighter1 Traits: %s

Fighter2 (ID: %s) is roasting on behalf of the character: %q (%s)
Fighter2 Traits: %s

Rules for Role-Based Roast Battle:
- Decide the winner based on how well they roasted on behalf of their assigned character (wit, creativity, originality, burn factor, and channeling the character's traits/persona).
- Evaluate if they stayed in character while delivering punchy roasts.`,
			fighter1, roles.Player1.Name, roles.Player1.Description, strings.Join(roles.Player1.RoastTraits, ", "),
			fighter2, roles.Player2.Name, roles.Player2.Description, strings.Join(roles.Player2.RoastTraits, ", "),
		)
	} else {
		rolesContext = `Rules:
- Pick the fighter who landed the better roasts overall based on wit, creativity, originality, and burn factor.`
	}

	prompt := fmt.Sprintf(
		`You are an expert roast battle judge. Decide who won this roast battle.

Fighter1 ID: %s
Fighter2 ID: %s

%s

Battle Transcript:
%s

Rules:
- Do NOT pick based on message count, only on quality.
- Respond with ONLY valid JSON, no markdown, no explanation, no extra text.

Required response format:
{"winner_id": "<UUID of the winning fighter>"}

The winner_id MUST be exactly one of: %s  OR  %s`,
		fighter1, fighter2,
		rolesContext,
		transcript,
		fighter1, fighter2,
	)

	result, err := j.client.Models.GenerateContent(
		ctx,
		"gemini-3-flash-preview",
		genai.Text(prompt),
		nil,
	)
	if err != nil {
		winner := coinFlip(fighter1, fighter2)
		fmt.Printf("[Judge] Gemini API error: %v — coin flip → winner: %s\n", err, winner)
		return winner, nil
	}

	raw := strings.TrimSpace(result.Text())
	// Strip potential markdown fences
	raw = strings.TrimPrefix(raw, "```json")
	raw = strings.TrimPrefix(raw, "```")
	raw = strings.TrimSuffix(raw, "```")
	raw = strings.TrimSpace(raw)

	var resp struct {
		WinnerID string `json:"winner_id"`
	}
	if err := json.Unmarshal([]byte(raw), &resp); err != nil {
		winner := coinFlip(fighter1, fighter2)
		fmt.Printf("[Judge] Bad response %q: %v — coin flip → winner: %s\n", raw, err, winner)
		return winner, nil
	}

	if resp.WinnerID != fighter1 && resp.WinnerID != fighter2 {
		winner := coinFlip(fighter1, fighter2)
		fmt.Printf("[Judge] Invalid winner_id %q — coin flip → winner: %s\n", resp.WinnerID, winner)
		return winner, nil
	}

	fmt.Printf("[Judge] Gemini verdict → winner: %s\n", resp.WinnerID)
	return resp.WinnerID, nil
}

func coinFlip(a, b string) string {
	if rand.Intn(2) == 0 {
		return a
	}
	return b
}
