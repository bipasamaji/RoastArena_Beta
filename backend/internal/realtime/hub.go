package realtime



type Hub struct {
	clients map[*Client]bool
	register chan *Client
	unregister chan *Client
	broadcast chan []byte
	validator TokenValidator
}

type TokenValidator func(token string) (userID string, err error)


func NewHub(validator TokenValidator) *Hub {
	return	&Hub{
		clients: make(map[*Client]bool),
		register: make(chan *Client),
		unregister: make(chan *Client),
		broadcast: make(chan []byte),
		validator: validator,
	}
}

func (h *Hub) Run() {
	for {
		select {
		case client := <-h.register:
			h.clients[client] = true
		case client := <-h.unregister:
			if _, ok := h.clients[client]; ok {
				close(client.send)
				delete(h.clients, client)
			}
			
		case message := <-h.broadcast:
			for client := range h.clients {
				select {
				case client.send <- message:
				
				default:
					close(client.send)
					delete(h.clients, client)

				}
			}
		}
	}
}