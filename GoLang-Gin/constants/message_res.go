package constants

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func ResponseSuccess(c *gin.Context, message string, data any) {
	response := gin.H{
		"status":  "ok",
		"message": message,
	}
	if data != nil {
		response["data"] = data

	}
	c.JSON(http.StatusOK, response)
}

func ResponseError(c *gin.Context, statusCode int, message string) {
	c.JSON(statusCode, gin.H{
		"status":  "error",
		"message": message,
	})
}
