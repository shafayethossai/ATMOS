package admin

import (
	"net/http"

	"backend/rest/middlewares"
)

func (h *Handler) RegisterRoutes(mux *http.ServeMux, manager *middlewares.Manager) {
	mux.Handle("GET /api/admin/stations",
		manager.With(http.HandlerFunc(h.ListStations), h.middlewares.RequireAdmin),
	)
	mux.Handle("POST /api/admin/stations",
		manager.With(http.HandlerFunc(h.CreateStation), h.middlewares.RequireAdmin),
	)
	mux.Handle("GET /api/admin/stations/{device_id}",
		manager.With(http.HandlerFunc(h.GetStation), h.middlewares.RequireAdmin),
	)
	mux.Handle("GET /api/admin/stations/{device_id}/device-requirement",
		manager.With(http.HandlerFunc(h.GetDeviceRequirement), h.middlewares.RequireAdmin),
	)
	mux.Handle("DELETE /api/admin/stations/{device_id}",
		manager.With(http.HandlerFunc(h.DeleteStation), h.middlewares.RequireAdmin),
	)
	mux.Handle("PATCH /api/admin/stations/{device_id}/devices",
		manager.With(http.HandlerFunc(h.UpdateDevices), h.middlewares.RequireAdmin),
	)
}
