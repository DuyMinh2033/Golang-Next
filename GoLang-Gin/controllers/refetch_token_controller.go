package controllers

import (
	"ProjectGo/utils"
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

func RefreshToken(c *gin.Context) {
	refreshToken, err := c.Cookie("refresh_token")
	fmt.Println("refreshToken", refreshToken)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Refresh token not provided"})
		return
	}

	secret := utils.GetEnv("JWT_SECRET_KEY")
	token, err := jwt.Parse(refreshToken, func(token *jwt.Token) (interface{}, error) {
		return []byte(secret), nil
	})
	if claims, ok := token.Claims.(jwt.MapClaims); ok && token.Valid {
		userID := claims["user_id"]

		tokenString, err := utils.GenerateToken(userID, 10*time.Minute)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not sign new access token"})
			return
		}
		c.SetCookie(
			"access_token",
			tokenString,
			3600*24,
			"/",
			"",
			false,
			false,
		)
		c.JSON(http.StatusOK, gin.H{"message": "Access token refreshed"})
	} else {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid refresh token"})
	}
}
