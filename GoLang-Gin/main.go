package main

import (
	"ProjectGo/middleware"
	"ProjectGo/routes"
	"ProjectGo/utils"
	"ProjectGo/ws"
	"time"

	"github.com/gin-gonic/gin"
)

func main() {
	utils.InitLoadEnv()
	utils.InitMongoDB(utils.GetEnv("MONGO_URI"))

	rdb := utils.InitConnectRedis()

	r := gin.Default()
	r.Use(utils.SetupCORS())
	r.Use(middleware.RateLimitMiddleware(rdb, 2000, 1*time.Minute))
	// r.Use(middleware.VerifySignature())
	ws.InnitSocket(r)

	routes.RegisterRoutes(r)
	r.Run("localhost:9000")
}
