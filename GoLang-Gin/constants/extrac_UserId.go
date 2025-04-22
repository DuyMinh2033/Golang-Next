package constants

import (
	"errors"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

func ExtractUserID(c *gin.Context) (primitive.ObjectID, error) {
	userVal, exists := c.Get("user")
	if !exists {
		return primitive.NilObjectID, errors.New("user not authorized")
	}
	userIDStr, ok := userVal.(string)
	if !ok {
		return primitive.NilObjectID, errors.New("invalid user ID type")
	}
	userID, err := primitive.ObjectIDFromHex(userIDStr)
	if err != nil {
		return primitive.NilObjectID, errors.New("invalid ObjectID format")
	}
	return userID, nil
}
