package middleware

import (
	"context"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
)

var ctx = context.Background()

// RateLimitMiddleware middleware to limit requests
func RateLimitMiddleware(redisClient *redis.Client, maxRequests int, duration time.Duration) gin.HandlerFunc {
	return func(c *gin.Context) {
		ip := c.ClientIP()

		key := "rl:" + ip
		count, err := redisClient.Get(ctx, key).Int()
		if err != nil && err != redis.Nil {
			c.AbortWithStatusJSON(500, gin.H{"error": "Internal server error"})
			return
		}

		if count+1 >= maxRequests {
			c.AbortWithStatusJSON(429, gin.H{"error": "Too many requests"})
			return
		}

		pipe := redisClient.TxPipeline()
		pipe.Incr(ctx, key)
		pipe.Expire(ctx, key, duration)
		_, err = pipe.Exec(ctx)
		if err != nil {
			c.AbortWithStatusJSON(500, gin.H{"error": "Redis error"})
			return
		}
		c.Next()
	}
}
