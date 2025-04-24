package controllers

import (
	"ProjectGo/constants"
	"ProjectGo/models"
	"ProjectGo/utils"
	"encoding/json"
	"fmt"
	"net/http"
	"sort"
	"time"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type MessageController struct {
	Collection *mongo.Collection
}

func NewMessageController() *MessageController {
	return &MessageController{
		Collection: utils.GetCollection("message"),
	}
}

var input struct {
	ReceiverID string `json:"receiverId"`
	Text       string `json:"text"`
	Image      string `json:"image"`
}

func (mc *MessageController) HandleSendMessage(c *gin.Context) {
	userId, exists := c.Get("user")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authorized"})
		return
	}
	if err := c.ShouldBindJSON(&input); err != nil || input.Text == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input or empty message"})
		return
	}

	senderObjID, err := primitive.ObjectIDFromHex(userId.(string))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid sender ID"})
		return
	}

	receiverObjID, err := primitive.ObjectIDFromHex(input.ReceiverID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid receiver ID"})
		return
	}

	msg := models.Message{
		ID:         primitive.NewObjectID(),
		SenderID:   senderObjID,
		ReceiverID: receiverObjID,
		Text:       input.Text,
		Image:      input.Image,
		CreatedAt:  time.Now(),
	}

	ctx, cancel := utils.MongoCtx()
	defer cancel()
	res, err := mc.Collection.InsertOne(ctx, msg)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Insert failed"})
		return
	}

	if cacheKey := createKeyMessage(userId.(string), input.ReceiverID); cacheKey != "" {
		if err := rdb.Del(ctx, cacheKey).Err(); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "del key redis error"})
			return
		}
	}

	type Res struct {
		Text       string             `json:"text"`
		ReceiverID primitive.ObjectID `json:"receiverId"`
		CreatedAt  time.Time          `json:"createdAt"`
		Image      string             `json:"image"`
	}
	response := Res{Text: msg.Text, Image: msg.Image, CreatedAt: msg.CreatedAt, ReceiverID: msg.ReceiverID}
	go NotifyForReceiver(msg.ReceiverID.Hex(), response)

	msg.ID = res.InsertedID.(primitive.ObjectID)
	constants.ResponseSuccess(c, "send message successful", response)
}

type RequestGetConversationDetails struct {
	ReceiverId string `json:"receiverId"`
	Page       int64  `json:"page"`
	Limit      int64  `json:"limit"`
}
type Res struct {
	Text       string             `json:"text"`
	Image      string             `json:"image"`
	ReceiverID primitive.ObjectID `json:"receiverId"`
	CreatedAt  time.Time          `json:"createdAt"`
}

func (mc *MessageController) HandleGetConversationDetails(c *gin.Context) {
	var request RequestGetConversationDetails
	if !constants.BindJSONOrAbort(c, &request) {
		return
	}

	receiverId, err := primitive.ObjectIDFromHex(request.ReceiverId)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid receiverId"})
		return
	}

	rawUserID, exists := c.Get("user")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authorized"})
		return
	}
	userID, err := primitive.ObjectIDFromHex(rawUserID.(string))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid userId"})
		return
	}

	ctx, cancel := utils.MongoCtx()
	defer cancel()

	// get cache
	cacheKey := createKeyMessage(rawUserID.(string), request.ReceiverId)
	if request.Page == 0 {
		cached, err := rdb.Get(ctx, cacheKey).Result()
		if err == nil && cached != "" {
			var cachedData []Res
			if err := json.Unmarshal([]byte(cached), &cachedData); err == nil {
				constants.ResponseSuccess(c, "conversations from cache", cachedData)
				return
			}
		}
	}

	filter := bson.M{
		"$or": []bson.M{
			{"senderId": userID, "receiverId": receiverId},
			{"senderId": receiverId, "receiverId": userID},
		},
	}

	if request.Limit <= 0 {
		request.Limit = 20
	}
	if request.Page < 0 {
		request.Page = 0
	}

	findOptions := options.Find()
	findOptions.SetLimit(request.Limit)
	findOptions.SetSort(bson.D{{Key: "createdAt", Value: -1}})
	findOptions.SetSkip(request.Page * request.Limit)
	findOptions.SetProjection(bson.M{
		"text":       1,
		"image":      1,
		"receiverId": 1,
		"createdAt":  1,
	})

	cursor, err := mc.Collection.Find(ctx, filter, findOptions)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get conversation details"})
		return
	}
	defer cursor.Close(ctx)

	var conversations []Res
	for cursor.Next(ctx) {
		var res Res
		if err := cursor.Decode(&res); err != nil {
			constants.ResponseError(c, http.StatusBadRequest, "Error reading conversation data")
		}
		conversations = append(conversations, res)
	}

	for i, j := 0, len(conversations)-1; i < j; i, j = i+1, j-1 {
		conversations[i], conversations[j] = conversations[j], conversations[i]
	}

	if request.Page == 0 {
		if convBytes, err := json.Marshal(conversations); err == nil {
			rdb.Set(ctx, cacheKey, convBytes, 5*time.Minute)
		}
	}
	constants.ResponseSuccess(c, "get conversations successful", conversations)
}

func createKeyMessage(userId, receiverId string) string {
	keys := []string{userId, receiverId}
	sort.Strings(keys)
	return fmt.Sprintf("conv:%s:%s", keys[0], keys[1])
}
