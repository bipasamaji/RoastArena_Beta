package realtime

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

type Hub struct {
	clients    map[string]*Client
	fighters   map[string]map[*Client]bool
	spectators map[string]map[*Client]bool
	rdb        *redis.Client
	register   chan *Client
	unregister chan *Client
	incoming   chan ClientMessage
	validator  TokenValidator
	redisEvents chan []byte
}

type ClientMessage struct {
	client  *Client
	message WSMessage
}

type TokenValidator func(token string) (userID string, err error)

func (h *Hub) ListenToRedisPubSub() {
	ctx := context.Background()
	pubsub := h.rdb.PSubscribe(ctx, "events:matchmaking", "battle:msg:*")
	defer pubsub.Close()

	for msg := range pubsub.Channel() {
		h.redisEvents <- []byte(msg.Payload)
	}
}

func NewHub(validator TokenValidator, rdb *redis.Client) *Hub {
	return &Hub{
		clients:     make(map[string]*Client),
		fighters:    make(map[string]map[*Client]bool),
		spectators:  make(map[string]map[*Client]bool),
		rdb:         rdb,
		register:    make(chan *Client),
		unregister:  make(chan *Client),
		incoming:    make(chan ClientMessage),
		validator:   validator,
		redisEvents: make(chan []byte),
	}
}

func (h *Hub) Run() {
	for {
		select {

		case client := <-h.register:
			h.clients[client.id] = client
			h.rdb.SAdd(context.Background(), "online:users", client.id)

		case client := <-h.unregister:
			if _, ok := h.clients[client.id]; ok {
				close(client.send)
				delete(h.clients, client.id)
				h.rdb.SRem(context.Background(), "online:users", client.id)
			}
			for battleID, fMap := range h.fighters {
				delete(fMap, client)
				if len(fMap) == 0 {
					delete(h.fighters, battleID)
				}
			}
			for battleID, sMap := range h.spectators {
				delete(sMap, client)
				if len(sMap) == 0 {
					delete(h.spectators, battleID)
				}
				h.rdb.SRem(context.Background(), "battle:"+battleID+":spectators", client.id)
			}

		case msg := <-h.incoming:
			switch msg.message.Type {
			case "spectate":
				battleID := msg.message.BattleID
				if _, ok := h.spectators[battleID]; !ok {
					h.spectators[battleID] = make(map[*Client]bool)
				}
				h.spectators[battleID][msg.client] = true
				h.rdb.SAdd(context.Background(), "battle:"+battleID+":spectators", msg.client.id)

			case "chat":
				if fMap, ok := h.fighters[msg.message.BattleID]; !ok || !fMap[msg.client] {
					continue
				}
				data, err := json.Marshal(msg.message)
				if err != nil {
					fmt.Printf("err occured in marsheling")
					continue
				}
				redisKey := "battle:" + msg.message.BattleID + ":msgs"
				h.rdb.RPush(context.Background(), redisKey, data)
				h.rdb.Expire(context.Background(), redisKey, 24*time.Hour)
				h.rdb.Publish(context.Background(), "battle:msg:"+msg.message.BattleID, data)

			case "find_match":
				err := h.rdb.ZAdd(context.Background(), "queue:active", redis.Z{
					Score:  1000, // elo rating — hardcoded for now
					Member: msg.client.id,
				}).Err()
				if err != nil {
					response := WSMessage{Type: "matchmaking_failed"}
					data, err := json.Marshal(response)
					if err != nil {
						continue
					}
					msg.client.send <- data
				}

			case "end_battle":
				if fMap, ok := h.fighters[msg.message.BattleID]; !ok || !fMap[msg.client] {
					continue
				}
				data, _ := json.Marshal(msg.message)
				h.rdb.Publish(context.Background(), "battle:msg:"+msg.message.BattleID, data)
				h.rdb.Publish(context.Background(), "events:battle_ended", msg.message.BattleID)
				// Clean up live battle tracking
				h.rdb.Del(context.Background(), "battle:"+msg.message.BattleID+":info")
				h.rdb.Del(context.Background(), "battle:"+msg.message.BattleID+":spectators")
			}

		case payloadBytes := <-h.redisEvents:
			var base struct {
				Type string `json:"type"`
			}
			if err := json.Unmarshal(payloadBytes, &base); err != nil {
				continue
			}
			switch base.Type {
			case "match_found":
				var payload struct {
					Type     string `json:"type"`
					BattleID string `json:"battle_id"`
					Fighter1 string `json:"fighter1"`
					Fighter2 string `json:"fighter2"`
				}
				if err := json.Unmarshal(payloadBytes, &payload); err != nil {
					continue
				}

				// Store live battle info in Redis for the REST API
				infoKey := "battle:" + payload.BattleID + ":info"
				h.rdb.HSet(context.Background(), infoKey,
					"fighter1", payload.Fighter1,
					"fighter2", payload.Fighter2,
					"started_at", fmt.Sprintf("%d", time.Now().Unix()),
				)
				h.rdb.Expire(context.Background(), infoKey, 24*time.Hour)

				if fighter1, ok := h.clients[payload.Fighter1]; ok {
					if _, ok := h.fighters[payload.BattleID]; !ok {
						h.fighters[payload.BattleID] = make(map[*Client]bool)
					}
					h.fighters[payload.BattleID][fighter1] = true
					fighter1.send <- payloadBytes
				}
				if fighter2, ok := h.clients[payload.Fighter2]; ok {
					if _, ok := h.fighters[payload.BattleID]; !ok {
						h.fighters[payload.BattleID] = make(map[*Client]bool)
					}
					h.fighters[payload.BattleID][fighter2] = true
					fighter2.send <- payloadBytes
				}

			case "chat":
				chatMsg := WSMessage{}
				if err := json.Unmarshal(payloadBytes, &chatMsg); err != nil {
					continue
				}
				if fMap, ok := h.fighters[chatMsg.BattleID]; ok {
					for c := range fMap {
						select {
						case c.send <- payloadBytes:
						default:
							close(c.send)
							delete(h.clients, c.id)
						}
					}
				}
				if sMap, ok := h.spectators[chatMsg.BattleID]; ok {
					for c := range sMap {
						select {
						case c.send <- payloadBytes:
						default:
							close(c.send)
							delete(h.clients, c.id)
						}
					}
				}
			}
		}
	}
}