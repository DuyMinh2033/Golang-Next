package controllers

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"sync"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

var (
	clients  = make(map[string]*websocket.Conn) //or map[string]*websocket.Conn{}
	mu       sync.RWMutex
	upgrader = websocket.Upgrader{
		CheckOrigin: func(r *http.Request) bool {
			return true
		}}
	ctx = context.Background()
)

type TypeMessage struct {
	Type string `json:"type"`
}
type MSG struct {
	Data any `json:"data"`
}
type SendMessage struct {
	Type    string `json:"type"`
	Message MSG    `json:"message"`
}

func HandleWebSocket(c *gin.Context) {
	userID := c.Query("userId")
	if userID == "" {
		fmt.Println("[WebSocket] Missing userId")
		return
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil) //Client Connection → Upgrade to WebSocket
	if err != nil {
		fmt.Printf("[WebSocket] Upgrade failed for %s: %v\n", userID, err)
		return
	}
	fmt.Printf("[WebSocket] Connected: %s\n", userID)

	saveClient(userID, conn)
	rdb.SAdd(ctx, "online_users", userID)
	broadcastStatus(userID, "USER_ONLINE")

	defer func() { // when conn.ReadMessage() is no longer read -> end of function
		removeClient(userID)
		rdb.SRem(ctx, "online_users", userID)
		broadcastStatus(userID, "USER_OFFLINE")
		fmt.Printf("[WebSocket] Disconnected: %s\n", userID)
	}()

	for {
		if _, _, err := conn.ReadMessage(); err != nil { //client interrupted → conn.ReadMessage returned error
			fmt.Printf("[WebSocket] Read error for %s: %v\n", userID, err)
			break
		}
	}
}

func NotifyForReceiver(receiverID string, msg interface{}) {
	payload, err := json.Marshal(SendMessage{
		Type:    "NEW_MESSAGE",
		Message: MSG{Data: msg},
	})
	if err != nil {
		fmt.Printf("[Notify] Marshal error: %v\n", err)
		return
	}

	if conn := getClient(receiverID); conn != nil {
		if err := conn.WriteMessage(websocket.TextMessage, payload); err != nil {
			fmt.Printf("[WebSocket] Notify failed for %s: %v\n", receiverID, err)
			removeClient(receiverID)
		} else {
			fmt.Printf("[WebSocket] Message sent to %s\n", receiverID)
		}
	} else {
		fmt.Printf("[WebSocket] No connection for %s\n", receiverID)
	}
}

func GetOnlineUsers(c *gin.Context) {
	users, err := rdb.SMembers(ctx, "online_users").Result()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Fetch failed"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"users": users})
}

func broadcastStatus(excludeUser, status string) {
	payload, err := json.Marshal(TypeMessage{Type: status})
	if err != nil {
		fmt.Printf("[Broadcast] Marshal error: %v\n", err)
		return
	}

	mu.RLock()
	defer mu.RUnlock()
	for uid, conn := range clients {
		if uid != excludeUser {
			_ = conn.WriteMessage(websocket.TextMessage, payload)
		}
	}
}

func saveClient(userID string, conn *websocket.Conn) {
	mu.Lock()
	clients[userID] = conn
	mu.Unlock()
}

func removeClient(userID string) {
	mu.Lock()
	if conn, ok := clients[userID]; ok {
		conn.Close()
		delete(clients, userID)
	}
	mu.Unlock()
}

func getClient(userID string) *websocket.Conn {
	mu.RLock()
	defer mu.RUnlock()
	return clients[userID]
}
