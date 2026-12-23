package index

import (
	laravel "go.laravel.com"
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

func Index(r *web.Request) *web.Response {
	return inertia.Render("Index", inertia.Props{"laravelVersion": laravel.Version})
}
