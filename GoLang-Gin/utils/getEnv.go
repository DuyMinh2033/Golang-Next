package utils

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

func InitLoadEnv() {
	if err := godotenv.Load(); err != nil {
		log.Println("Warning: Could not load .env file:", err)
	}
}

func GetEnv(key string) string {
	if key == "" {
		log.Println("Warning: Environment variable key is empty")
		return ""
	}

	value := os.Getenv(key)
	if value == "" {
		log.Printf("Warning: Environment variable %s not found or is empty\n", key)
	}
	return value
}
