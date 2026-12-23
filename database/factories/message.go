package factories

import (
	"app/models"
	"go.laravel.com/factory"
)

var Message = factory.New(func(fake *factory.Faker) models.Message {
	return models.Message{Body: fake.Sentence()}
})
