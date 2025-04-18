package models

import "go.mongodb.org/mongo-driver/bson/primitive"

type User struct {
	ID       primitive.ObjectID   `json:"id" bson:"_id"`
	Name     string               `json:"name" binding:"required" bson:"name"`
	PassWord string               `json:"password" binding:"required" bson:"password"`
	Email    string               `json:"email" binding:"required,email" bson:"email"`
	Contacts []primitive.ObjectID `json:"contacts"`
}
	