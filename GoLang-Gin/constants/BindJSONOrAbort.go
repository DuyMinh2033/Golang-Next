package constants

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func BindJSONOrAbort(c *gin.Context, obj interface{}) bool {
	if err := c.ShouldBindJSON(obj); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JSON payload"})
		c.Abort()
		return false
	}
	return true
}
