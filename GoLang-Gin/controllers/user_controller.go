package controllers

import (
	"ProjectGo/constants"
	"ProjectGo/models"
	"ProjectGo/utils"
	"context"
	"fmt"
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

func ensureEmailIndex(collection *mongo.Collection) error {
	ctx, cancel := utils.MongoCtx()
	defer cancel()
	mod := mongo.IndexModel{
		Keys:    bson.M{"email": 1},
		Options: options.Index().SetUnique(true).SetName("email_unique_idx"),
	}
	_, err := collection.Indexes().CreateOne(ctx, mod)
	return err
}

func (uc *UserController) HandleSignUp(c *gin.Context) {
	var user models.User
	if !constants.BindJSONOrAbort(c, &user) {
		return
	}

	// Create email index (once)
	if err := ensureEmailIndex(uc.Collection); err != nil {
		fmt.Println("err", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create email index"})
		return
	}
	user.ID = primitive.NewObjectID()
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(user.PassWord), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
		return
	}
	user.PassWord = string(hashedPassword)
	ctx, cancel := utils.MongoCtx()
	defer cancel()
	if _, err := uc.Collection.InsertOne(ctx, user); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to insert todo"})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message": "You have successfully registered an account.",
		"status":  "ok",
	})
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
	err := uc.Collection.FindOne(ctx, bson.M{"email": input.Email}, opts).Decode(&user) //decode convert result from DD to struct
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not found"})
		return
	}

	if !constants.CheckPasswordHash(input.Password, user.Password) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	accessToken, err := utils.GenerateToken(user.ID, 60*time.Minute)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not sign access token"})
		return
	}

	refreshToken, err := utils.GenerateToken(user.ID, 24*time.Hour)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not sign refresh token"})
		return
	}

	// Non-blocking Redis save
	go func(uid string) {
		rdb := utils.GetRedis()
		_ = rdb.Set(context.Background(), "user:"+uid, uid, 0).Err()
	}(user.ID.Hex())

	// Set cookies
	c.SetCookie("access_token", accessToken, 86400, "/", "", false, false)
	c.SetCookie("refresh_token", refreshToken, 86400*7, "api/auth/refetch-token", "", false, false)

	c.JSON(http.StatusOK, gin.H{
		"message": "You have logged in successfully!",
		"status":  "ok",
	})
}

// getUser
type UserIDStruct struct {
	ID primitive.ObjectID `bson:"_id" json:"userId"`
}

func (uc *UserController) HandleGetUser(c *gin.Context) {

	var minimalUser UserIDStruct
	userId, exists := c.Get("user")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authorized"})
		return
	}
	ctx, cancel := utils.MongoCtx()
	defer cancel()
	userIdHex, err := primitive.ObjectIDFromHex(userId.(string))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ObjectID format"})
		return
	}
	//optimize query db
	projection := bson.M{"_id": 1}
	opts := options.FindOne().SetProjection(projection)
	err = uc.Collection.FindOne(ctx, bson.M{"_id": userIdHex}, opts).Decode(&minimalUser)

	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message": "User authenticated",
		"status":  "ok",
		"data": gin.H{
			"userId": minimalUser.ID,
		},
	})
}

func (uc *UserController) HandleLogout(c *gin.Context) {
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

	c.JSON(200, gin.H{
		"message": "Logged out and all cookies cleared.",
		"status":  "ok",
	})
}
