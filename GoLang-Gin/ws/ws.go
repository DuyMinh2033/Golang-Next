package ws

import (
	"ProjectGo/utils"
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
	mu       sync.Mutex
	upgrader = websocket.Upgrader{
		CheckOrigin: func(r *http.Request) bool {
			return true
		}}
	rdb = utils.GetRedis()
	ctx = context.Background()
)

type TypeMessage struct {
	Type string `json:"type"`
}

type SendMessage struct {
	Type    string `json:"type"`
	Message string `json:"message"`
}

func HandleWebSocket(c *gin.Context) {
	userID := c.Query("userId")

	if userID == "" {
		fmt.Println("[WebSocket] Connection rejected: missing userId")
		return
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil) //Client Connection → Upgrade to WebSocket
	if err != nil {
		fmt.Printf("[WebSocket] Upgrade failed for user %s: %v\n", userID, err)
		return
	} else {
		fmt.Printf("[WebSocket] Connection established for user %s\n", userID)
	}

	mu.Lock()
	clients[userID] = conn
	mu.Unlock()
	rdb.SAdd(ctx, "online_users", userID)
	BroadcastOnlineChange(userID, "USER_ONLINE")
	defer func() { // when conn.ReadMessage() is no longer read -> end of function
		mu.Lock()
		delete(clients, userID)
		mu.Unlock()
		conn.Close()
		rdb.SRem(ctx, "online_users", userID)
		BroadcastOnlineChange(userID, "USER_OFFLINE")
		fmt.Printf("[WebSocket] Connection closed for user %s\n", userID)
	}()

	for {
		_, _, err := conn.ReadMessage() //client interrupted → conn.ReadMessage returned error
		if err != nil {
			fmt.Printf("[WebSocket] Read error for user %s: %v\n", userID, err)
			break
		}
	}
}

// Notify receiver
func NotifyForReceiver(receiverID string, message string) {
	sendMessagePayload := SendMessage{
		Type:    "NEW_MESSAGE",
		Message: message,
	}
	payload, err := json.Marshal(sendMessagePayload)
	if err != nil {
		fmt.Printf("[Broadcast] Marshal error: %v\n", err)
		return
	}

	mu.Lock()
	defer mu.Unlock()
	if conn, ok := clients[receiverID]; ok {
		err := conn.WriteMessage(websocket.TextMessage, payload)
		if err != nil {
			fmt.Printf("[WebSocket] Failed to notify user %s: %v\n", receiverID, err)
			conn.Close()
			delete(clients, receiverID)
		} else {
			fmt.Printf("[WebSocket] Message sent to user %s\n", receiverID)
		}
	} else {
		fmt.Printf("[WebSocket] No active connection for user %s\n", receiverID)
	}
}

func GetOnlineUsers(c *gin.Context) {
	users, err := rdb.SMembers(ctx, "online_users").Result()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch online users"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"users": users})
}

func BroadcastOnlineChange(excludeUser string, typeMessage string) {
	typeMessages := TypeMessage{
		Type: typeMessage,
	}
	payload, err := json.Marshal(typeMessages)
	if err != nil {
		fmt.Printf("[Broadcast] Marshal error: %v\n", err)
		return
	}

	mu.Lock()
	defer mu.Unlock()
	for uid, conn := range clients {
		if uid != excludeUser {
			conn.WriteMessage(websocket.TextMessage, payload)
		}
	}
}

func InnitSocket(r *gin.Engine) {
	r.GET("/ws", HandleWebSocket)
	r.POST("api/ws/online-users", GetOnlineUsers)
}
