package models

import (
	"go.laravel.com/model"
	"time"
)

type Message struct {
	model.Model
	ID        int64     `json:"id"`
	UserID    int64     `json:"user_id"`
	Body      string    `json:"body"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	User      *User     `json:"user,omitzero" model:"belongs_to"`
}
