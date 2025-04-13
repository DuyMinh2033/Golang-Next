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
	PassWord string `json:"password" binding:"required"`
}

func (uc *UserController) HandleSignIn(c *gin.Context) {
	var loginRequest LoginInput
	if !constants.BindJSONOrAbort(c, &loginRequest) {
		return
	}

	var user models.User
	ctx, cancel := utils.MongoCtx()
	defer cancel()

	err := uc.Collection.FindOne(ctx, bson.M{"email": loginRequest.Email}).Decode(&user) //decode convert result from DD to struct
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not found"})
		return
	}

	if !constants.CheckPasswordHash(loginRequest.PassWord, user.PassWord) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	accessTokenString, err := utils.GenerateToken(user.ID, 60*time.Minute)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not sign accessToken"})
		return
	}

	refetchTokenString, err := utils.GenerateToken(user.ID, 24*time.Hour)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not sign refetchToken"})
		return
	}

	go func() {
		rdb := utils.GetRedis()
		userId := user.ID.Hex()
		key := "user:" + userId
		err := rdb.Set(context.Background(), key, userId, 0).Err()
		if err != nil {
			fmt.Printf("Redis set error: %v\n", err)
		}
	}()

	c.SetCookie(
		"access_token",
		accessTokenString,
		3600*24, // life time (1 day)
		"/",     // path
		"",      // use current domain name
		false,   // Secure (only HTTPS)
		false,   // HttpOnly (block JavaScript access)
	)
	c.SetCookie("refresh_token", refetchTokenString, 3600*24*7, "api/auth/refetch-token", "", false, false)

	c.JSON(http.StatusOK, gin.H{
		"message": "You have logged in successfully!",
		"status":  "ok",
		"data": gin.H{
			"userId": user.ID,
		},
	})
}

// getUser
func (uc *UserController) HandleGetUser(c *gin.Context) {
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
	result := uc.Collection.FindOne(ctx, bson.M{"_id": userIdHex})
	if err := result.Err(); err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "User authenticated",
		"status":  "ok",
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
	})
}
