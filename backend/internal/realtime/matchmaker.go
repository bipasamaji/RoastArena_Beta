package realtime

import (
	"encoding/json"
	"fmt"
	"time"
	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
	"context"																																
)

type Matchmaker struct {
	rdb *redis.Client
}


func NewMatchmaker(rdb *redis.Client) *Matchmaker{
	return &Matchmaker{
		rdb: rdb,
	}
}


func (m *Matchmaker) Run()	{
	ctx := context.Background()
	for {
		time.Sleep(1 * time.Second)
		results, err := m.rdb.ZPopMin(ctx, "queue:active", 2).Result()

		if err!=nil {
			continue
		}

		if len(results) < 2 {
			if len(results) == 1 {
				m.rdb.ZAdd(ctx, "queue:active", redis.Z{
					Score: results[0].Score,
					Member: results[0].Member,
				})
			}
			continue
		}

		fighter1 := results[0].Member.(string)
		fighter2 := results[1].Member.(string)
		battleID := uuid.New().String()

		payload := map[string]interface{}{
			"type":     "match_found",
			"battle_id": battleID,
			"fighter1": fighter1,
			"fighter2": fighter2,
		}

		data, _ := json.Marshal(payload)

		m.rdb.Publish(ctx, "events:matchmaking", data)
		
		fmt.Printf("Match created: %s vs %s in %s\n", fighter1, fighter2, battleID)
	}
}