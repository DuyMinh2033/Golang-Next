package main

import (
	"ProjectGo/middleware"
	"ProjectGo/routes"
	"ProjectGo/utils"
	"github.com/gin-contrib/gzip"
	"github.com/gin-gonic/gin"
	"time"
)

func main() {
	utils.InitLoadEnv()
	utils.InitMongoDB(utils.GetEnv("MONGO_URI"))

	rdb := utils.InitConnectRedis()

	r := gin.Default()
	r.Use(gzip.Gzip(gzip.DefaultCompression)) //helps return faster response with slow network
	r.Use(utils.SetupCORS())
	r.Use(middleware.RateLimitMiddleware(rdb, 1000, 1*time.Minute))
	// r.Use(middleware.VerifySignature())

	routes.RegisterRoutes(r)
	r.Run(":9000")
}
