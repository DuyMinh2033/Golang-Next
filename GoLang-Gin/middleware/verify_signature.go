package middleware

import (
	"ProjectGo/utils"
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
)

func VerifySignature() gin.HandlerFunc {
	return func(c *gin.Context) {
		secret := utils.GetEnv("SECRET_KEY_SIGNATURE")
		if secret == "" {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Missing SIGNATURE_SECRET"})
			return
		}

		signature := c.GetHeader("x-signature")
		timestampStr := c.GetHeader("x-timestamp")
		if signature == "" || timestampStr == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Missing signature headers"})
			return
		}

		timestamp, err := strconv.ParseInt(timestampStr, 10, 64)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Invalid timestamp"})
			return
		}

		if time.Now().UnixMilli()-timestamp > 5*60*1000 {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Request expired"})
			return
		}

		body, err := io.ReadAll(c.Request.Body)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Unable to read body"})
			return
		}
		c.Request.Body = io.NopCloser(bytes.NewBuffer(body))

		var rawData map[string]interface{}
		if err := json.Unmarshal(body, &rawData); err != nil {
			c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Invalid JSON"})
			return
		}

		unsignedPart, _ := json.Marshal(struct {
			Data      interface{} `json:"data"`
			Timestamp int64       `json:"timestamp"`
		}{Data: rawData, Timestamp: timestamp})

		mac := hmac.New(sha256.New, []byte(secret))
		mac.Write(unsignedPart)
		expectedSig := hex.EncodeToString(mac.Sum(nil))

		if !hmac.Equal([]byte(expectedSig), []byte(signature)) {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid signature"})
			return
		}

		c.Request.Body = io.NopCloser(bytes.NewBuffer(body))
		c.Next()
	}
}
