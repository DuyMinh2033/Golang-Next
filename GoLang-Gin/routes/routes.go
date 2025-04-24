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
		user.POST("/get-user", middleware.AuthMiddleware(), userController.HandleGetUser)
		user.POST("/refetch-token", controllers.RefreshToken)
		user.POST(("/logout"), middleware.AuthMiddleware(), userController.HandleLogout)
		user.POST(("/get-contacts"), middleware.AuthMiddleware(), userController.HandleGetContacts)
	}

	messageController := controllers.NewMessageController()
	message := api.Group("/message")
	{
		message.POST("/send-message", middleware.AuthMiddleware(), messageController.HandleSendMessage)
		message.POST("/get-details", middleware.AuthMiddleware(), messageController.HandleGetConversationDetails)
	}

	friendController := controllers.NewFriendController()
	friend := api.Group("/friend")
	{
		friend.POST("/add-friend", middleware.AuthMiddleware(), friendController.AddFriend)
		friend.POST("/get-list", middleware.AuthMiddleware(), friendController.GetListFriend)
		friend.POST("/confirm", middleware.AuthMiddleware(), friendController.ConfirmFriend)
	}

	websocket := api.Group("/ws")
	{
		websocket.GET("/", controllers.HandleWebSocket)
		websocket.POST("/online-users", controllers.GetOnlineUsers)
	}
}
