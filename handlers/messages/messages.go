package messages

import (
	"app/events"
	"app/models"
	"go.laravel.com/event"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
	"slices"
)

type NewMessage struct {
	Body string `json:"body"`
}

func (f *NewMessage) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Body, rule.Required, rule.Max(2000)))
}
func Index(r *web.Request) *web.Response {
	messages, err := model.Query[models.Message]().With("user").OrderByDesc("id").Limit(100).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	slices.Reverse(messages)
	return inertia.Render("Chat", inertia.Props{"messages": messages, "user": models.CurrentUser(r)})
}
func Store(r *web.Request) *web.Response {
	form, err := r.Validate[NewMessage]()
	if err != nil {
		return web.Fail(err)
	}
	message := models.Message{UserID: models.CurrentUser(r).ID, Body: form.Body}
	if err := model.Create(r, &message); err != nil {
		return web.Fail(err)
	}
	if err := event.Dispatch(r, events.MessagePosted{}); err != nil {
		return web.Fail(err)
	}
	return web.Redirect("/")
}
