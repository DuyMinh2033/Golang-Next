package ws

import (
	"ProjectGo/utils"
	"context"
	"fmt"
	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	"net/http"
	"sync"
)

var (
	clients  = make(map[string]*websocket.Conn)
	mu       sync.Mutex
	upgrader = websocket.Upgrader{
		CheckOrigin: func(r *http.Request) bool {
			return true
		}}
	rdb = utils.GetRedis()
	ctx = context.Background()
)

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
	rdb.SAdd(ctx, "online_users", userID)
	fmt.Println("hello")
	BroadcastOnlineChange(userID, []byte(fmt.Sprintf("{\"event\":\"user_online\",\"userId\":\"%s\"}", userID)))
	defer func() {
		fmt.Println("run at ")
		mu.Lock()
		delete(clients, userID)
		mu.Unlock()
		conn.Close()
		rdb.SRem(ctx, "online_users", userID)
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

func GetOnlineUsers(c *gin.Context) {
	users, err := rdb.SMembers(ctx, "online_users").Result()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch online users"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"users": users})
}

func BroadcastOnlineChange(excludeUser string, payload []byte) {
	mu.Lock()
	defer mu.Unlock()
	for uid, conn := range clients {
		if uid == excludeUser {
			continue
		}
		conn.WriteMessage(websocket.TextMessage, payload)
	}
}

func InnitSocket(r *gin.Engine) {
	r.GET("/ws", HandleWebSocket)
	r.POST("api/ws/online-users", GetOnlineUsers)
}
