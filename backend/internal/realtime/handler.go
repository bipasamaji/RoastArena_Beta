package realtime

import (
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/gorilla/websocket"
)


type Client struct {
	id	string	
	conn	*websocket.Conn	
	send	chan []byte	
	hub	*Hub
}

type WSMessage struct {
	Type      string          `json:"type"`
	BattleID  string          `json:"battle_id,omitempty"`
	SenderID  string          `json:"sender_id,omitempty"`
	Payload   json.RawMessage `json:"payload"`
	Timestamp int64           `json:"ts"`
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin:     func(r *http.Request) bool { return true },
}


func (c *Client) writePump() {
	defer c.conn.Close()

	for message := range c.send {
		if err:=c.conn.WriteMessage(websocket.TextMessage, message); err !=nil{
			break;
		}
				
	}
}


func (c *Client) readPump() {
	defer func() {
		c.hub.unregister<-c
		c.conn.Close()
	}()

	for {
		var env WSMessage
		if err := c.conn.ReadJSON(&env); err != nil {
			break
		}

		c.hub.incoming <- ClientMessage{client: c, message: env}
	}

}

func (h *Hub) ServeWS(w http.ResponseWriter, r *http.Request) {

	tokenString := r.URL.Query().Get("token")
	userID, err := h.validator(tokenString)

	if err!=nil{
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	c, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		fmt.Printf("there is some error")
		return
	}



	client := &Client{
		id: userID,
		conn: c,
		send: make(chan []byte, 256),
		hub: h,
	}


	h.register<-client																																																																						
	go client.writePump();

	client.readPump();

	


}
