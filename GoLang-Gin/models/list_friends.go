package models

import "go.mongodb.org/mongo-driver/bson/primitive"

type ListFriends struct {
	ID     primitive.ObjectID `json:"id" bson:"_id"`
	From   primitive.ObjectID `json:"from" binding:"required" `
	To     primitive.ObjectID `json:"to" binding:"required"`
	Status string             `json:"status" binding:"required"` //"pending", "accepted", "reject"
}
