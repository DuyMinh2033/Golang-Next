package utils

import (
	"github.com/golang-jwt/jwt/v5"
	"time"
)

func GenerateToken(userID interface{}, duration time.Duration) (string, error) {
	secret := GetEnv("JWT_SECRET_KEY")
	claims := jwt.MapClaims{
		"user_id": userID,
		"exp":     time.Now().Add(duration).Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(secret))
}
