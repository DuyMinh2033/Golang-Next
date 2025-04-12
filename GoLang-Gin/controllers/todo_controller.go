package controllers

import (
	"ProjectGo/models"
	"ProjectGo/utils"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

type TodoController struct {
	Collection *mongo.Collection
}

func NewTodo() *TodoController {
	return &TodoController{
		Collection: utils.GetCollection("todos"),
	}
}

func (ct *TodoController) CreateTodoHandler(c *gin.Context) {
	var todo models.Todo
	if err := c.ShouldBindJSON(&todo); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JSON payload"})
		return
	}
	todo.ID = primitive.NewObjectID()
	ctx, cancel := utils.MongoCtx()
	defer cancel()
	if _, err := ct.Collection.InsertOne(ctx, todo); err != nil {
		log.Printf("Insert failed: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to insert todo"})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message": "Todo creation request received",
		"todo":    todo,
	})
}

func (ct *TodoController) GetAllTodosHandler(c *gin.Context) {
	var todos []models.Todo

	ctx, cancel := utils.MongoCtx()
	defer cancel()

	cursor, err := ct.Collection.Find(ctx, bson.M{})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch todos"})
		return
	}

	defer cursor.Close(ctx)

	if err := cursor.All(ctx, &todos); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to decode todos"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Todos fetched successfully",
		"todos":   todos,
	})
}

func (ct *TodoController) DeleteTodoHandler(c *gin.Context) {
	id := c.Param("id")
	objectID, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID format"})
		return
	}

	ctx, cancel := utils.MongoCtx()
	defer cancel()
	if _, err = ct.Collection.DeleteOne(ctx, bson.M{"_id": objectID}); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete todo"})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message": "Todo deletion request received",
		"id":      id,
	})
}

func (ct *TodoController) UpdateTodoHandler(c *gin.Context) {
	id := c.Param("id")
	objectID, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID format"})
		return
	}

	var updatedTodo models.Todo
	if err := c.ShouldBindJSON(&updatedTodo); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JSON body"})
		return
	}
	ctx, cancel := utils.MongoCtx()
	defer cancel()
	filter := bson.M{"_id": objectID}
	update := bson.M{"$set": bson.M{"todo": updatedTodo.Todo}}

	result, err := ct.Collection.UpdateOne(ctx, filter, update)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update todo"})
		return
	}
	if result.MatchedCount == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Todo not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Todo updated successfully",
		"id":      id,
	})
}
