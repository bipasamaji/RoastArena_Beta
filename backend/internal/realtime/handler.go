package realtime

import (
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/gorilla/websocket"
)


type Client struct {
	ID	string	
	Conn	*websocket.Conn	
	Send	chan []byte	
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

func ServeWS(w http.ResponseWriter, r *http.Request) {

	tokenString := r.URL.Query().Get("token")
	if tokenString == "" {
		http.Error(w, "not good", 401)
		return
	}

	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		fmt.Printf("there is some error")
		return
	}

	client := Client{
		ID: "temp-fighter-id",
		Conn: conn,
		Send: make(chan []byte, 256),
	}

	defer client.Conn.Close()

	for {
		var env WSMessage
		if err := client.Conn.ReadJSON(&env); err != nil {
			break
		}

	fmt.Printf("The type of the message is %s \n", env.Type)

	}


}
