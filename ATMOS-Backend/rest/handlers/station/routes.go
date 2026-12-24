package station

import (
	"net/http"

	"backend/rest/middlewares"
)

func (h *Handler) RegisterRoutes(mux *http.ServeMux, manager *middlewares.Manager) {
	mux.Handle("GET /api/stations/{id}/latest",
		manager.With(http.HandlerFunc(h.GetLatest), h.middlewares.AuthenticateJWT),
	)
	mux.Handle("GET /api/stations/{id}/history",
		manager.With(http.HandlerFunc(h.GetHistory), h.middlewares.AuthenticateJWT),
	)
	mux.Handle("POST /api/sensor-data",
		manager.With(http.HandlerFunc(h.IngestReading), h.middlewares.RequireSensorKey),
	)

	mux.Handle("GET /api/forecast/hourly",
		manager.With(http.HandlerFunc(h.GetHourlyForecast), h.middlewares.AuthenticateJWT),
	)
	mux.Handle("GET /api/forecast/daily",
		manager.With(http.HandlerFunc(h.GetDailyForecast), h.middlewares.AuthenticateJWT),
	)
}
