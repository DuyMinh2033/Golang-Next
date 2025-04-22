package controllers

import (
	"ProjectGo/constants"
	"ProjectGo/models"
	"ProjectGo/utils"
	"ProjectGo/ws"
	"net/http"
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

func (mc *MessageController) HandleSendMessage(c *gin.Context) {
	var input struct {
		SenderID   string `json:"senderId"`
		ReceiverID string `json:"receiverId"`
		Text       string `json:"text"`
		Image      string `json:"image"`
	}
	userId, exists := c.Get("user")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authorized"})
		return
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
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

	if input.Text == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Message must have text"})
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

	go ws.NotifyForReceiver(msg.ReceiverID.Hex(), msg.Text)

	ctx, cancel := utils.MongoCtx()
	defer cancel()
	res, err := mc.Collection.InsertOne(ctx, msg)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Insert failed"})
		return
	}

	msg.ID = res.InsertedID.(primitive.ObjectID)
	c.JSON(http.StatusOK, msg)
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

	rawUserID, exists := c.Get("user")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authorized"})
		return
	}

	receiverId, err := primitive.ObjectIDFromHex(request.ReceiverId)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid receiverId"})
		return
	}

	userID, err := primitive.ObjectIDFromHex(rawUserID.(string))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid userId"})
		return
	}

	ctx, cancel := utils.MongoCtx()
	defer cancel()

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
	c.JSON(http.StatusOK, gin.H{"conversations": conversations})
}
