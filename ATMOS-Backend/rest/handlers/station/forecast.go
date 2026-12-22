package station

import (
	"database/sql"
	"encoding/json"
	"errors"
	"log"
	"net/http"

	"backend/util"
)

func hourlyCacheReady(raw json.RawMessage) bool {
	if len(raw) == 0 {
		return false
	}
	var obj struct {
		Status string `json:"status"`
	}
	return json.Unmarshal(raw, &obj) == nil && obj.Status == "ok"
}

func dailyCacheReady(raw json.RawMessage) bool {
	if len(raw) == 0 {
		return false
	}
	var obj struct {
		Forecast []json.RawMessage `json:"forecast"`
	}
	return json.Unmarshal(raw, &obj) == nil && len(obj.Forecast) > 0
}

// GetHourlyForecast is built from live device readings, which the ML API stores
// under the device station's ML location — so it follows the station, not the
// user's profile area (unlike the daily forecast).
func (h *Handler) GetHourlyForecast(w http.ResponseWriter, r *http.Request) {
	stationID := r.URL.Query().Get("station")
	if stationID == "" {
		stationID = "UITS-01"
	}
	mlStation := util.StationToMLStation(stationID)

	payload, err := h.forecastRepo.GetLatestHourlyForecast("device1", mlStation)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		util.SendError(w, http.StatusInternalServerError, "failed to get hourly forecast")
		return
	}

	// If cache is empty or not ready (e.g. warming_up/no_data), fetch live from ML API.
	if !hourlyCacheReady(payload) && h.mlClient != nil {
		if live, mlErr := h.mlClient.FetchHourly("device1", mlStation); mlErr == nil {
			_ = h.forecastRepo.UpsertHourlyForecast("device1", mlStation, live)
			payload = live
		} else {
			log.Printf("forecast: live hourly fetch %s failed: %v", mlStation, mlErr)
		}
	}

	if len(payload) == 0 {
		util.SendData(w, http.StatusOK, map[string]any{
			"status":     "no_data",
			"ml_station": mlStation,
			"message":    "No forecast available yet",
			"forecasts":  []any{},
		})
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	w.Write(payload) //nolint:errcheck
}

func (h *Handler) GetDailyForecast(w http.ResponseWriter, r *http.Request) {
	mlStation := h.resolveMLStation(r)

	payload, err := h.forecastRepo.GetLatestDailyForecast("device1", mlStation)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		util.SendError(w, http.StatusInternalServerError, "failed to get daily forecast")
		return
	}

	// If cache is empty or had no_data, fetch live from ML API.
	if !dailyCacheReady(payload) && h.mlClient != nil {
		if live, mlErr := h.mlClient.FetchDaily("device1", mlStation, 30); mlErr == nil {
			_ = h.forecastRepo.UpsertDailyForecast("device1", mlStation, live)
			payload = live
		} else {
			log.Printf("forecast: live daily fetch %s failed: %v", mlStation, mlErr)
		}
	}

	if len(payload) == 0 {
		util.SendData(w, http.StatusOK, map[string]any{
			"status":     "no_data",
			"ml_station": mlStation,
			"message":    "No forecast available yet",
			"forecast":   []any{},
		})
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	w.Write(payload) //nolint:errcheck
}

// resolveMLStation returns the ML station for this request.
// Priority: JWT user's saved ml_station → query param → "Dhaka".
func (h *Handler) resolveMLStation(r *http.Request) string {
	if userID, ok := r.Context().Value("userID").(string); ok && userID != "" {
		if user, err := h.userRepo.FindByID(userID); err == nil && user.MLStation != "" {
			return user.MLStation
		}
	}
	if loc := r.URL.Query().Get("location"); loc != "" {
		return loc
	}
	return "Dhaka"
}
