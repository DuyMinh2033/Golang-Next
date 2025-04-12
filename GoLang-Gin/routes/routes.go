package routes

import (
	"ProjectGo/controllers"
	"ProjectGo/middleware"

	"github.com/gin-gonic/gin"
)

func RegisterRoutes(r *gin.Engine) {
	todoController := controllers.NewTodo()

	api := r.Group("/api")
	todo := api.Group("/todo")
	{
		todo.POST("/add-todo", todoController.CreateTodoHandler)
		todo.GET("/get-all", todoController.GetAllTodosHandler)
		todo.DELETE("/:id", todoController.DeleteTodoHandler)
		todo.PUT("/:id", todoController.UpdateTodoHandler)
	}

	userController := controllers.NewUserController()
	user := api.Group("/auth")
	{
		user.POST("/sign-in", userController.HandleSignIn)
		user.POST("/sign-up", userController.HandleSignUp)
		user.GET("/get-user", middleware.AuthMiddleware(), userController.HandleGetUser)
		user.GET("/refetch-token", controllers.RefreshToken)
	}
}
