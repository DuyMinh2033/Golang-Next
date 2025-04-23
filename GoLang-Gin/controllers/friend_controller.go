package controllers

import (
	"ProjectGo/constants"
	"ProjectGo/models"
	"ProjectGo/utils"
	"context"
	"encoding/json"
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type FriendController struct {
	Collection *mongo.Collection
}

func NewFriendController() *FriendController {
	return &FriendController{
		Collection: utils.GetCollection("list-friends"),
	}
}

type Request struct {
	Email string `json:"email"`
}
type UserIdTo struct {
	ID primitive.ObjectID `json:"id" bson:"_id"`
}

func (fc *FriendController) AddFriend(c *gin.Context) {
	userModel := utils.GetCollection("users")
	var req Request
	if !constants.BindJSONOrAbort(c, &req) {
		return
	}

	userId, exists := c.Get("user")
	if !exists {
		constants.ResponseError(c, http.StatusUnauthorized, "User not authorized")
		return
	}

	ctx, cancel := utils.MongoCtx()
	defer cancel()
	projection := bson.M{"_id": 1}
	opts := options.FindOne().SetProjection(projection)
	var userIdTo UserIdTo
	err := userModel.FindOne(ctx, bson.M{"email": req.Email}, opts).Decode(&userIdTo)

	if err != nil {
		constants.ResponseError(c, http.StatusBadRequest, "User email not found")
		return
	}

	userIdHex, err := primitive.ObjectIDFromHex(userId.(string))
	if err != nil {
		constants.ResponseError(c, http.StatusBadRequest, "Invalid ObjectID format")
		return
	}
	
	if userIdHex == userIdTo.ID {
		constants.ResponseError(c, http.StatusBadRequest, "Can't request to be friends this email")
		return
	}

	err = fc.Collection.FindOne(ctx, bson.M{"to": userIdTo.ID}, opts).Err()
	if err == nil {
		constants.ResponseError(c, http.StatusConflict, "You already add friend")
		return
	}

	friend := models.ListFriends{
		ID:     primitive.NewObjectID(),
		Status: "pending",
		From:   userIdHex,
		To:     userIdTo.ID,
	}

	if _, err := fc.Collection.InsertOne(ctx, friend); err != nil {
		constants.ResponseError(c, http.StatusBadRequest, "Add friend fail")
		return
	}
	constants.ResponseSuccess(c, "Add friend successful", nil)
}

// get list
func (fc *FriendController) GetListFriend(c *gin.Context) {
	userID, err := constants.ExtractUserID(c)
	if err != nil {
		constants.ResponseError(c, http.StatusUnauthorized, err.Error())
		return
	}

	ctx, cancel := utils.MongoCtx()
	defer cancel()

	// get value from cache
	cacheKey := "listFr:" + userID.Hex()
	if result, err := rdb.Get(ctx, cacheKey).Result(); result != "" && err == nil {
		var cacheData []interface{}
		if err := json.Unmarshal([]byte(result), &cacheData); err == nil {
			constants.ResponseSuccess(c, "list friends from cache", cacheData)
			return
		}
	}

	filter := bson.M{
		"$or": []bson.M{
			{"from": userID},
			{"to": userID},
		},
	}

	cursor, err := fc.Collection.Find(ctx, filter)
	if err != nil {
		constants.ResponseError(c, http.StatusInternalServerError, "Failed to get friends")
		return
	}
	defer cursor.Close(ctx)

	var friends []models.ListFriends
	var userIDs []primitive.ObjectID

	for cursor.Next(ctx) {
		var friend models.ListFriends
		if err := cursor.Decode(&friend); err != nil {
			continue
		}
		if friend.From == userID {
			userIDs = append(userIDs, friend.To)
		} else {
			userIDs = append(userIDs, friend.From)
		}
		friends = append(friends, friend)
	}

	if err := cursor.Err(); err != nil {
		constants.ResponseError(c, http.StatusInternalServerError, "Cursor error")
		return
	}

	if len(userIDs) == 0 {
		constants.ResponseSuccess(c, "get list friend successful", []interface{}{})
		return
	}

	userCollection := utils.GetCollection("users")
	userCursor, err := userCollection.Find(ctx, bson.M{"_id": bson.M{"$in": userIDs}})
	if err != nil {
		constants.ResponseError(c, http.StatusInternalServerError, "Failed to fetch users")
		return
	}
	defer userCursor.Close(ctx)
	userMap := make(map[primitive.ObjectID]models.User)
	for userCursor.Next(ctx) {
		var u models.User
		if err := userCursor.Decode(&u); err != nil {
			continue
		}
		userMap[u.ID] = u
	}

	var results []map[string]interface{}
	for _, friend := range friends {
		var otherID primitive.ObjectID
		isReceiver := false

		if friend.From == userID {
			otherID = friend.To
		} else {
			otherID = friend.From
			isReceiver = true
		}

		user, exists := userMap[otherID]
		if !exists {
			continue
		}

		result := map[string]interface{}{
			"friend_id": friend.ID.Hex(),
			"status":    friend.Status,
			"user": map[string]interface{}{
				"id":    user.ID.Hex(),
				"email": user.Email,
				"name":  user.Name,
			},
			"can_confirm": isReceiver && friend.Status == "pending",
		}
		results = append(results, result)
	}

	convertToJson, _ := json.Marshal(results)
	_ = rdb.Set(ctx, cacheKey, convertToJson, 5*time.Minute).Err()
	constants.ResponseSuccess(c, "get list friend successful", results)
}

type ConfirmRequest struct {
	FriendID string `json:"friendId" binding:"required"`
}

func (fc *FriendController) ConfirmFriend(c *gin.Context) {
	userID, err := constants.ExtractUserID(c)
	if err != nil {
		constants.ResponseError(c, http.StatusUnauthorized, err.Error())
		return
	}

	var req ConfirmRequest
	if !constants.BindJSONOrAbort(c, &req) {
		return
	}

	friendID, err := primitive.ObjectIDFromHex(req.FriendID)
	if err != nil {
		constants.ResponseError(c, http.StatusBadRequest, "invalid friend ID")
		return
	}

	ctx, cancel := utils.MongoCtx()
	defer cancel()

	filter := bson.M{"from": friendID, "to": userID, "status": "pending"}
	update := bson.M{"$set": bson.M{"status": "accepted"}}
	res, err := fc.Collection.UpdateOne(ctx, filter, update)
	if err != nil || res.MatchedCount == 0 {
		constants.ResponseError(c, http.StatusBadRequest, "no pending request found")
		return
	}

	errCh := make(chan error, 2)
	var wg sync.WaitGroup
	wg.Add(2)

	go func() {
		defer wg.Done()
		errCh <- updateContact(ctx, userID, friendID)
	}()

	go func() {
		defer wg.Done()
		errCh <- updateContact(ctx, friendID, userID)
	}()

	wg.Wait()
	close(errCh)

	for err := range errCh {
		if err != nil {
			constants.ResponseError(c, http.StatusInternalServerError, "failed to update contacts")
			return
		}
	}

	constants.ResponseSuccess(c, "Friend confirmed successfully", nil)
}

func updateContact(ctx context.Context, userID, contactID primitive.ObjectID) error {
	userModel := utils.GetCollection("users")
	_, err := userModel.UpdateOne(ctx,
		bson.M{"_id": userID},
		bson.M{"$addToSet": bson.M{"contacts": contactID}},
	)
	return err
}
