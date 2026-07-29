package realtime

import (
	"encoding/json"
	"fmt"
	"net/http"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

const (
	// Time allowed to write a message to the peer.
	writeWait = 10 * time.Second
	// Time allowed to read the next pong message from the peer.
	pongWait = 45 * time.Second
	// Send pings to peer with this period. Must be less than pongWait.
	pingPeriod = 30 * time.Second
	// Maximum message size allowed from peer.
	maxMessageSize = 4096

	// Per-client incoming message rate limit (token bucket). Bounds how much
	// Redis/Postgres/Gemini load a single (buggy or abusive) client can cause.
	msgRateLimitPerSec = 5.0
	msgRateBurst       = 10.0
)

// Client is a single authenticated WebSocket connection.
type Client struct {
	id        string
	conn      *websocket.Conn
	send      chan []byte
	hub       *Hub
	closeOnce sync.Once // guards close(send) to prevent double-close panics

	rateTokens float64 // token bucket state — only touched from readPump's goroutine
	rateLast   time.Time
}

// allowMessage enforces a per-client token-bucket rate limit on incoming
// messages. Only called from readPump, so no locking is needed.
func (c *Client) allowMessage() bool {
	now := time.Now()
	c.rateTokens += now.Sub(c.rateLast).Seconds() * msgRateLimitPerSec
	if c.rateTokens > msgRateBurst {
		c.rateTokens = msgRateBurst
	}
	c.rateLast = now

	if c.rateTokens < 1 {
		return false
	}
	c.rateTokens--
	return true
}

// closeSend closes the send channel exactly once, safely.
// Closing the send channel signals writePump to exit, which in turn
// causes readPump to return, which queues an unregister for full cleanup.
func (c *Client) closeSend() {
	c.closeOnce.Do(func() { close(c.send) })
}

// WSMessage is the envelope for all WebSocket protocol messages.
type WSMessage struct {
	Type      string          `json:"type"`
	BattleID  string          `json:"battle_id,omitempty"`
	SenderID  string          `json:"sender_id,omitempty"`
	Payload   json.RawMessage `json:"payload,omitempty"`
	Timestamp int64           `json:"ts,omitempty"`
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin:     func(r *http.Request) bool { return true },
}

// ─── Write Pump ───────────────────────────────────────────────────────────────

// writePump pumps messages from the hub's send channel to the WebSocket.
// It also sends periodic pings to detect dead connections.
func (c *Client) writePump() {
	ticker := time.NewTicker(pingPeriod)
	defer func() {
		ticker.Stop()
		c.conn.Close()
	}()

	for {
		select {
		case message, ok := <-c.send:
			c.conn.SetWriteDeadline(time.Now().Add(writeWait))
			if !ok {
				// Hub closed the channel.
				c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}
			if err := c.conn.WriteMessage(websocket.TextMessage, message); err != nil {
				return
			}

		case <-ticker.C:
			c.conn.SetWriteDeadline(time.Now().Add(writeWait))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

// ─── Read Pump ────────────────────────────────────────────────────────────────

// readPump pumps messages from the WebSocket to the hub.
// It sets a read deadline refreshed on every pong, enabling fast detection
// of dropped connections (within ~45 seconds).
func (c *Client) readPump() {
	defer func() {
		c.hub.unregister <- c
		c.conn.Close()
	}()

	c.conn.SetReadLimit(maxMessageSize)
	c.conn.SetReadDeadline(time.Now().Add(pongWait))
	c.conn.SetPongHandler(func(string) error {
		c.conn.SetReadDeadline(time.Now().Add(pongWait))
		return nil
	})

	for {
		var env WSMessage
		if err := c.conn.ReadJSON(&env); err != nil {
			if websocket.IsUnexpectedCloseError(err,
				websocket.CloseGoingAway,
				websocket.CloseAbnormalClosure,
				websocket.CloseNormalClosure,
			) {
				fmt.Printf("ws read error client=%s: %v\n", c.id, err)
			}
			break
		}
		// Reset read deadline on every real message (not just pongs)
		c.conn.SetReadDeadline(time.Now().Add(pongWait))
		if !c.allowMessage() {
			continue // drop silently — client is exceeding the rate limit
		}
		c.hub.incoming <- ClientMessage{client: c, message: env}
	}
}

// ─── HTTP Upgrade Handler ─────────────────────────────────────────────────────

func (h *Hub) ServeWS(w http.ResponseWriter, r *http.Request) {
	tokenString := r.URL.Query().Get("token")
	userID, err := h.validator(tokenString)
	if err != nil {
		fmt.Printf("ws upgrade error (unauthorized): %v\n", err)
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		fmt.Printf("ws upgrade error: %v\n", err)
		return
	}

	fmt.Printf("ws client connected: %s\n", userID)

	client := &Client{
		id:         userID,
		conn:       conn,
		send:       make(chan []byte, 256),
		hub:        h,
		rateTokens: msgRateBurst,
		rateLast:   time.Now(),
	}

	h.register <- client

	go client.writePump()
	client.readPump() // blocks until disconnect
}
