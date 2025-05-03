package utils

import (
	"context"
	"fmt"
	"log"
	"sync"

	"github.com/redis/go-redis/v9"
)

var (
	redisClient *redis.Client
	once        sync.Once
)

// InitConnectRedis initializes Redis connection once
func InitConnectRedis() *redis.Client {
	once.Do(func() {
		addr := GetEnv("ADDR_REDIS")
		redisClient = redis.NewClient(&redis.Options{
			Addr:     addr,
			Password: "",
			DB:       0,
		})

		if pong, err := redisClient.Ping(context.Background()).Result(); err != nil {
			log.Fatalf("Cannot connect with Redis: %v", err)
		} else {
			fmt.Println("Connected to Redis successfully!", pong)
		}
	})
	if redisClient == nil {
		log.Fatal("Redis client is nil after initialization. Exiting.")
	}

	return redisClient
}

// GetRedis returns the shared Redis client
func GetRedis() *redis.Client {
	if redisClient == nil {
		InitConnectRedis()
	}
	return redisClient
}
