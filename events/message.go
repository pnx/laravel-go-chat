package events

import "go.laravel.com/broadcast"

type MessagePosted struct{}

func (MessagePosted) BroadcastOn() []broadcast.Channel {
	return []broadcast.Channel{broadcast.Private("room")}
}
