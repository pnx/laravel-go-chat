package feature_test

import (
	"net/url"
	"testing"

	"app/database/factories"
	"app/events"
	"app/tests"
	"go.laravel.com/broadcast"
	"go.laravel.com/broadcasttest"
	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
)

func TestGuestsAreSentToSignIn(t *testing.T) {
	client := tests.New(t)
	client.Get("/").AssertRedirect("/login").AssertInertia("Auth")
	client.Post("/messages", url.Values{"body": {"Hello"}}).AssertRedirect("/login")
	client.AssertDatabaseCount("messages", 0)
}

func TestMembersCanShareMessages(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	broadcasts := broadcasttest.New(client)
	client.ActingAs(&user).Post("/messages", url.Values{"body": {"Hello everyone!"}}).AssertRedirect("/").AssertInertia("Chat")
	client.AssertDatabaseHas("messages", db.Values{"user_id": user.ID, "body": "Hello everyone!"})
	broadcasts.AssertBroadcasted(func(_ events.MessagePosted, b broadcasttest.Broadcast) bool {
		return len(b.Channels) == 1 && b.Channels[0] == broadcast.Private("room")
	})
	client.ActingAs(&user).Get("/").AssertInertia("Chat").AssertProp("messages.0.body", "Hello everyone!").AssertProp("messages.0.user.name", user.Name)
}

func TestMessagesRequireText(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	client.ActingAs(&user).From("/").Post("/messages", url.Values{"body": {"   "}}).AssertRedirectBackWithErrors("body")
	client.AssertDatabaseCount("messages", 0)
}

func TestRegistrationAndLogin(t *testing.T) {
	client := tests.New(t)
	client.Post("/register", url.Values{"name": {"Ada"}, "email": {"ada@example.com"}, "password": {"password123"}}).AssertRedirect("/").AssertInertia("Chat")
	client.AssertDatabaseHas("users", db.Values{"email": "ada@example.com", "name": "Ada"})
	client.Post("/logout", nil).AssertRedirect("/login")
	client.Post("/login", url.Values{"email": {"ada@example.com"}, "password": {"password123"}}).AssertRedirect("/").AssertInertia("Chat")
}

func TestRoomChannelRequiresSignIn(t *testing.T) {
	client := tests.New(t, laraveltest.Env(map[string]string{
		"BROADCAST_CONNECTION": "reverb",
		"REVERB_APP_ID":        "test-app",
		"REVERB_APP_KEY":       "test-key",
		"REVERB_APP_SECRET":    "test-secret",
	}))
	payload := url.Values{"channel_name": {"private-room"}, "socket_id": {"123.456"}}
	client.PostJSON("/broadcasting/auth", map[string]string{"channel_name": "private-room", "socket_id": "123.456"}).AssertForbidden()
	user := client.Create(factories.User)
	client.ActingAs(&user).Post("/broadcasting/auth", payload).AssertOK()
}
