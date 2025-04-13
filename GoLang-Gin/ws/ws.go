package ws

import (
	"fmt"
	"net/http"
	"sync"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

// Global connection map
var clients = make(map[string]*websocket.Conn)
var mu sync.Mutex

// Upgrade HTTP to WebSocket
var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

// HandleWebSocket upgrades the connection and stores it
func HandleWebSocket(c *gin.Context) {
	userID := c.Query("userId")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Missing userId"})
		fmt.Println("[WebSocket] Connection rejected: missing userId")
		return
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		fmt.Printf("[WebSocket] Upgrade failed for user %s: %v\n", userID, err)
		return
	}

	fmt.Printf("[WebSocket] Connection established for user %s\n", userID)

	mu.Lock()
	clients[userID] = conn
	mu.Unlock()

	defer func() {
		mu.Lock()
		delete(clients, userID)
		mu.Unlock()
		conn.Close()
		fmt.Printf("[WebSocket] Connection closed for user %s\n", userID)
	}()

	for {
		_, _, err := conn.ReadMessage()
		if err != nil {
			fmt.Printf("[WebSocket] Read error for user %s: %v\n", userID, err)
			break
		}
		// Can add handling of client-side pings/messages here if needed
	}
}

// NotifyUser sends a message to the user via WebSocket
func NotifyUser(userID string, message []byte) {
	mu.Lock()
	defer mu.Unlock()
	if conn, ok := clients[userID]; ok {
		err := conn.WriteMessage(websocket.TextMessage, message)
		if err != nil {
			fmt.Printf("[WebSocket] Failed to notify user %s: %v\n", userID, err)
			conn.Close()
			delete(clients, userID)
		} else {
			fmt.Printf("[WebSocket] Message sent to user %s\n", userID)
		}
	} else {
		fmt.Printf("[WebSocket] No active connection for user %s\n", userID)
	}
}
func InnitSocket(r *gin.Engine) {
	r.GET("/ws", HandleWebSocket)
}
