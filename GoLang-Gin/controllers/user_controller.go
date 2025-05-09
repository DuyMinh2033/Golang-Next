package controllers

import (
	"ProjectGo/constants"
	"ProjectGo/models"
	"ProjectGo/utils"
	"context"
	"encoding/json"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"golang.org/x/crypto/bcrypt"
)

type UserController struct {
	Collection *mongo.Collection
}

func NewUserController() *UserController {
	return &UserController{
		Collection: utils.GetCollection("users"),
	}
}

// controllers/user_controller.go
func (uc *UserController) HandleSignUp(c *gin.Context) {
	var user models.User
	if !constants.BindJSONOrAbort(c, &user) {
		return
	}

	ctx, cancel := utils.MongoCtx()
	defer cancel()

	err := uc.Collection.FindOne(ctx, bson.M{"email": user.Email}).Err()
	if err == nil {
		constants.ResponseError(c, http.StatusConflict, "Email already exists")
		return
	}
	if err != mongo.ErrNoDocuments {
		constants.ResponseError(c, http.StatusBadRequest, "Database error")
		return
	}

	user.ID = primitive.NewObjectID()

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(user.PassWord), bcrypt.DefaultCost)
	if err != nil {
		constants.ResponseError(c, http.StatusBadRequest, "Failed to hash password")
		return
	}

	user.PassWord = string(hashedPassword)
	if _, err := uc.Collection.InsertOne(ctx, user); err != nil {
		constants.ResponseError(c, http.StatusBadRequest, "Failed to insert todo")
		return
	}
	constants.ResponseSuccess(c, "You have successfully registered an account.", nil)
}

// login
type LoginInput struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type userAuth struct {
	ID       primitive.ObjectID `bson:"_id"`
	Password string             `bson:"password"`
}

func (uc *UserController) HandleSignIn(c *gin.Context) {
	var input LoginInput
	if !constants.BindJSONOrAbort(c, &input) {
		return
	}

	var user userAuth
	ctx, cancel := utils.MongoCtx()
	defer cancel()
	//only need to _id, password
	projection := bson.M{"_id": 1, "password": 1}
	opts := options.FindOne().SetProjection(projection)
	err := uc.Collection.FindOne(ctx, bson.M{"email": input.Email}, opts).Decode(&user)
	if err != nil {
		constants.ResponseError(c, http.StatusUnauthorized, "User not found")
		return
	}

	if !constants.CheckPasswordHash(input.Password, user.Password) {
		constants.ResponseError(c, http.StatusUnauthorized, "Invalid password")
		return
	}

	accessToken, err := utils.GenerateToken(user.ID, 60*time.Minute)
	if err != nil {
		constants.ResponseError(c, http.StatusInternalServerError, "Could not sign access token")
		return
	}

	refreshToken, err := utils.GenerateToken(user.ID, 24*time.Hour)
	if err != nil {
		constants.ResponseError(c, http.StatusInternalServerError, "Could not sign refresh token")
		return
	}

	go func(uid string) {
		_ = rdb.Set(context.Background(), "user:"+uid, uid, 0).Err()
	}(user.ID.Hex())

	// Set cookies
	c.SetCookie("access_token", accessToken, 86400, "/", "", false, false)
	c.SetCookie("refresh_token", refreshToken, 86400*7, "api/auth/refetch-token", "", false, false)
	constants.ResponseSuccess(c, "You have logged in successfully!", nil)
}

// getUser
type UserIDStruct struct {
	ID    primitive.ObjectID `bson:"_id" json:"userId"`
	Name  string             `bson:"name" json:"name"`
	Email string             `bson:"email" json:"email"`
	Image string             `bson:"image" json:"image"`
}

func (uc *UserController) HandleGetUser(c *gin.Context) {
	var minimalUser UserIDStruct
	userId, _ := c.Get("user")
	ctx, cancel := utils.MongoCtx()
	defer cancel()
	userIdHex, err := primitive.ObjectIDFromHex(userId.(string))
	if err != nil {
		constants.ResponseError(c, http.StatusBadRequest, "Invalid ObjectID format")
		return
	}
	//optimize query db
	err = uc.Collection.FindOne(ctx, bson.M{"_id": userIdHex}, options.FindOne().SetProjection(bson.M{"_id": 1, "email": 1, "name": 1, "image": 1})).Decode(&minimalUser)
	if err != nil {
		constants.ResponseError(c, http.StatusUnauthorized, "User not found")
		return
	}
	constants.ResponseSuccess(c, "User authenticated", gin.H{
		"userId": minimalUser.ID,
		"name":   minimalUser.Name,
		"email":  minimalUser.Email,
		"image":  minimalUser.Image,
	})
}

func (uc *UserController) HandleLogout(c *gin.Context) {
	userId, exists := c.Get("user")
	if !exists {
		constants.ResponseError(c, http.StatusBadRequest, "Invalid UserID")
		return
	}

	err := rdb.Del(context.Background(), "user:"+userId.(string)).Err()
	if err != nil {
		constants.ResponseError(c, http.StatusInternalServerError, "Failed to delete Redis key")
		return
	}

	c.SetCookie(
		"access_token",
		"",
		-1,    // MaxAge < 0 => delete
		"/",   // Same path as when it was set
		"",    // Same domain
		false, // Same Secure
		false, // Same HttpOnly
	)

	c.SetCookie(
		"refresh_token",
		"",
		-1,
		"api/auth/refetch-token",
		"",
		false,
		false,
	)
	constants.ResponseSuccess(c, "Logged out and all cookies cleared.", nil)
}

// get contacts
type UserBrief struct {
	ID    primitive.ObjectID `json:"id" bson:"_id"`
	Name  string             `json:"name"`
	Email string             `json:"email"`
}

func (uc *UserController) HandleGetContacts(c *gin.Context) {
	userID, err := constants.ExtractUserID(c)
	if err != nil {
		constants.ResponseError(c, http.StatusUnauthorized, err.Error())
		return
	}

	ctx, cancel := utils.MongoCtx()
	defer cancel()
	redisKey := "contacts:" + userID.Hex()
	cached, err := rdb.Get(ctx, redisKey).Result()
	if err == nil && cached != "" {
		var cachedContacts []UserBrief
		if err := json.Unmarshal([]byte(cached), &cachedContacts); err == nil {
			constants.ResponseSuccess(c, "get contacts from cache", cachedContacts)
			return
		}
	}

	type ContactsStruct struct {
		Contacts []primitive.ObjectID `json:"contacts"`
	}
	var contactsDoc ContactsStruct
	projection := bson.M{"contacts": 1}
	opts := options.FindOne().SetProjection(projection)
	err = uc.Collection.FindOne(ctx, bson.M{"_id": userID}, opts).Decode(&contactsDoc)
	if err != nil {
		constants.ResponseError(c, http.StatusBadRequest, "User not found")
		return
	}

	if len(contactsDoc.Contacts) == 0 {
		constants.ResponseSuccess(c, "no contacts", []interface{}{})
		return
	}

	cursor, err := uc.Collection.Find(ctx, bson.M{
		"_id": bson.M{"$in": contactsDoc.Contacts},
	}, options.Find().SetProjection(bson.M{
		"_id":   1,
		"name":  1,
		"email": 1,
	}))
	if err != nil {
		constants.ResponseError(c, http.StatusInternalServerError, "Failed to fetch contact details")
		return
	}
	defer cursor.Close(ctx)

	contacts := make([]UserBrief, 0, len(contactsDoc.Contacts)) // avoid memory reallocation
	for cursor.Next(ctx) {
		var user UserBrief
		if err := cursor.Decode(&user); err != nil {
			constants.ResponseError(c, http.StatusInternalServerError, "Failed to decode contact details")
			return
		}
		contacts = append(contacts, user)
	}
	if err := cursor.Err(); err != nil {
		constants.ResponseError(c, http.StatusInternalServerError, "Cursor error")
		return
	}
	constants.ResponseSuccess(c, "get contacts with info successful", contacts)
	jsonData, _ := json.Marshal(contacts)
	rdb.Set(ctx, redisKey, jsonData, time.Minute*10)
}
