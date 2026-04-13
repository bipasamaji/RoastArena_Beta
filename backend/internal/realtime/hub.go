package realtime

import (
	"context"
	"encoding/json"
	"github.com/redis/go-redis/v9"
)





type Hub struct {
	clients map[string]*Client
	rooms map[string]map[*Client]bool
	rdb *redis.Client
	register chan *Client
	unregister chan *Client
	incoming chan ClientMessage
	validator TokenValidator
	matchEvents chan []byte
}

type ClientMessage struct {
	client *Client
	message WSMessage
}

type TokenValidator func(token string) (userID string, err error)



func (h *Hub) ListenToRedisPubSub() {
	ctx := context.Background()
	pubsub := h.rdb.Subscribe(ctx, "events:matchmaking")
	defer pubsub.Close()

	for msg := range pubsub.Channel(){
		h.matchEvents<- []byte(msg.Payload)
	}
}

func NewHub(validator TokenValidator, rdb *redis.Client) *Hub {
	return	&Hub{
		clients: make(map[string]*Client),
		rooms: make(map[string]map[*Client]bool),
		rdb: rdb,							
		register: make(chan *Client),
		unregister: make(chan *Client),
		incoming: make(chan ClientMessage),
		validator: validator,
		matchEvents: make(chan []byte),
	}
}

func (h *Hub) Run() {
	for {
		select {

			case client := <-h.register:
				h.clients[client.id] = client


			case client := <-h.unregister:
				if _, ok := h.clients[client.id]; ok {
					close(client.send)
					delete(h.clients, client.id)
				}
				for battleID, roomMap := range h.rooms {
					delete(roomMap, client)
					if len(roomMap) == 0 {
						delete(h.rooms, battleID)
					}
				}

				
				
			case msg := <-h.incoming:
				switch msg.message.Type {
				case "join_room":
					battleID :=	msg.message.BattleID
					if _, ok := h.rooms[battleID]; !ok {
						h.rooms[battleID] = make(map[*Client]bool)
					}
					h.rooms[battleID][msg.client] = true

				case "chat":
					battleID :=	msg.message.BattleID
					if _, ok := h.rooms[battleID]; ok {
						data, err := json.Marshal(msg.message); if err !=nil {
							continue
						}
						clientMap := h.rooms[battleID]
						for client := range clientMap																																										{
							select{
							case client.send <- data:
							default:
								close(client.send)
								delete(h.clients, client.id)
							}
						}
					}

				case "find_match":
					err := h.rdb.ZAdd(context.Background(), "queue:active", redis.Z{
						Score: 1000, // elo rating will change hardcoding
						Member: msg.client.id,
					}).Err()

					if err != nil {
						response := WSMessage{
							Type: "Matchmaking failed",
						}
						data, err := json.Marshal(response); if err != nil {
							continue
						}
						msg.client.send <- data
					}

				}
			
			case payloadBytes := <-h.matchEvents:
				var payload struct {
					Type	string `json:"type"`
					BattleID	string `json:"battle_id"`
					Fighter1	string `json:"fighter1"`
					Fighter2	string `json:"fighter2"`
				}
				if err := json.Unmarshal(payloadBytes, &payload); err != nil {
					continue
				}
				fighter1, ok := h.clients[payload.Fighter1]; if ok {
					if _, ok := h.rooms[payload.BattleID]; !ok {
						h.rooms[payload.BattleID] = make(map[*Client]bool)
					}
					h.rooms[payload.BattleID][fighter1] = true
					fighter1.send <- payloadBytes
				}
				fighter2, ok := h.clients[payload.Fighter2]; if ok {
					if _, ok := h.rooms[payload.BattleID]; !ok {
						h.rooms[payload.BattleID] = make(map[*Client]bool)
					}
					h.rooms[payload.BattleID][fighter2] = true
					fighter2.send <- payloadBytes
				}
		}
	}
	
}