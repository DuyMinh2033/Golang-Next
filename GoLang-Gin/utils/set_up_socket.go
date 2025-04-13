package utils

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"sync"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	"github.com/redis/go-redis/v9"
)

type Client struct {
	ID   string
	Conn *websocket.Conn
}

var (
	rdb       *redis.Client
	ctx       = context.Background()
	clients   = make(map[string]*Client)
	clientsMu sync.Mutex
	upgrader  = websocket.Upgrader{
		CheckOrigin: func(r *http.Request) bool {
			return true
		},
	}
)

func getOnlineUsers(c *gin.Context) {
	onlineIDs, err := rdb.SMembers(ctx, "online_users").Result()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get online users"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"online_users": onlineIDs})
}

func handleWebSocket(c *gin.Context) {
	userID := c.Query("id")
	if userID == "" {
		c.String(http.StatusBadRequest, "Missing id")
		return
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Println("Upgrade error:", err)
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer conn.Close()

	client := &Client{ID: userID, Conn: conn}

	clientsMu.Lock()
	clients[userID] = client
	clientsMu.Unlock()

	if err := rdb.SAdd(ctx, "online_users", userID).Err(); err != nil {
		log.Printf("Redis SAdd error: %v", err)
	}

	log.Println("User connected", userID)

	defer func() {
		fmt.Println("userDisconnect", userID)
		clientsMu.Lock()
		delete(clients, userID)
		clientsMu.Unlock()

		if err := rdb.SRem(ctx, "online_users", userID).Err(); err != nil {
			log.Printf("Redis SRem error: %v", err)
		}
		log.Println("User disconnected", userID)
	}()

	for {
		msgType, msg, err := conn.ReadMessage()
		if err != nil {
			log.Println("Read error:", err)
			break
		}
		log.Printf("[%s] %s", userID, msg)

		reply := fmt.Sprintf("Server received from %s: %s", userID, msg)
		if err := conn.WriteMessage(msgType, []byte(reply)); err != nil {
			log.Println("Write error:", err)
			break
		}
	}
}

func SetUpSocket(r *gin.Engine) {
	rdb = GetRedis()
	r.GET("/ws", handleWebSocket)
	r.GET("/online", getOnlineUsers)
}
