package realtime

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

type Archiver struct {
	rdb *redis.Client
	db  *pgxpool.Pool
}

func NewArchiver(rdb *redis.Client, db *pgxpool.Pool) *Archiver {
	return &Archiver{
		rdb: rdb,
		db:  db,
	}
}

func (a *Archiver) Run() {
	ctx := context.Background()
	pubsub := a.rdb.Subscribe(ctx, "events:battle_ended")
	defer pubsub.Close()

	fmt.Println("Archiver worker listening for ended battles ....")

	for msg := range pubsub.Channel() {
		battleID := msg.Payload
		redisKey := "battle:" + battleID + ":msgs"

		messages, err := a.rdb.LRange(ctx, redisKey, 0, -1).Result()
		if err != nil {
			fmt.Printf("Failed to archive battle %s: %v\n", battleID, err)
			continue
		}						
		
		var rows [][]any

		for _, chatJSON := range messages{
			wsMsg := WSMessage{}
			err := json.Unmarshal([]byte(chatJSON), &wsMsg)
			if err != nil{
				continue
			}

			rows = append(rows, []any{
				battleID,
				wsMsg.SenderID,
				wsMsg.Payload,
				time.UnixMilli(wsMsg.Timestamp),
			})
		}
		if len(rows)>0 {
			_, err = a.db.CopyFrom(
						ctx,
						pgx.Identifier{"battle_messages"},
						[]string{"battle_id", "sender_id", "content", "sent_at"},
						pgx.CopyFromRows(rows),
			)
		}
		if err != nil {
			fmt.Printf("Bulk insert failed for battle %s: %v\n", battleID, err)
		} else {
			fmt.Printf("Successfully archived %d messages for battle %s\n", len(rows), battleID)
			a.rdb.Del(ctx, redisKey)
		}
		
	}
}
