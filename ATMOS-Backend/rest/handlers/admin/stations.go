package admin

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"backend/repo"
	"backend/util"
)

// GET /api/admin/stations
// Returns all admin stations with latest cached AQI from forecast.
func (h *Handler) ListStations(w http.ResponseWriter, r *http.Request) {
	stations, err := h.adminRepo.ListStations()
	if err != nil {
		util.SendError(w, http.StatusInternalServerError, "failed to list stations")
		return
	}

	type stationRow struct {
		ID              int64   `json:"id"`
		Name            string  `json:"name"`
		DeviceID        string  `json:"device_id"`
		MLStation       string  `json:"ml_station"`
		Scenario        string  `json:"scenario"`
		AreaFt2         float64 `json:"area_ft2"`
		HeightFt        float64 `json:"height_ft"`
		CadrCfm         float64 `json:"cadr_cfm"`
		DevicesDeployed int     `json:"devices_deployed"`
		CurrentAQI      *int    `json:"current_aqi"`
		CurrentLevel    string  `json:"current_level"`
	}

	rows := make([]stationRow, 0, len(stations))
	for _, s := range stations {
		row := stationRow{
			ID:              s.ID,
			Name:            s.Name,
			DeviceID:        s.DeviceID,
			MLStation:       s.MLStation,
			Scenario:        s.Scenario,
			AreaFt2:         s.AreaFt2,
			HeightFt:        s.HeightFt,
			CadrCfm:         s.CadrCfm,
			DevicesDeployed: s.DevicesDeployed,
		}

		// Try to get latest AQI from hourly forecast cache.
		payload, err := h.forecastRepo.GetLatestHourlyForecast(s.DeviceID, s.MLStation)
		if err == nil && payload != nil {
			var fc map[string]any
			if json.Unmarshal(payload, &fc) == nil {
				if cur, ok := fc["current"].(map[string]any); ok {
					if aqi, ok := cur["aqi"].(float64); ok {
						v := int(aqi)
						row.CurrentAQI = &v
					}
					if level, ok := cur["level"].(string); ok {
						row.CurrentLevel = level
					}
				}
			}
		}

		rows = append(rows, row)
	}

	util.SendData(w, http.StatusOK, rows)
}

// GET /api/admin/stations/{device_id}
// Returns station detail with latest hourly + daily forecasts.
func (h *Handler) GetStation(w http.ResponseWriter, r *http.Request) {
	deviceID := r.PathValue("device_id")
	if deviceID == "" {
		util.SendError(w, http.StatusBadRequest, "device_id required")
		return
	}

	station, err := h.adminRepo.GetStation(deviceID)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			util.SendError(w, http.StatusNotFound, "station not found")
			return
		}
		util.SendError(w, http.StatusInternalServerError, "failed to get station")
		return
	}

	hourly, _ := h.forecastRepo.GetLatestHourlyForecast(station.DeviceID, station.MLStation)
	daily, _ := h.forecastRepo.GetLatestDailyForecast(station.DeviceID, station.MLStation)

	var hourlyData any
	var dailyData any
	if hourly != nil {
		json.Unmarshal(hourly, &hourlyData) //nolint:errcheck
	}
	if daily != nil {
		json.Unmarshal(daily, &dailyData) //nolint:errcheck
	}

	util.SendData(w, http.StatusOK, map[string]any{
		"station":         station,
		"hourly_forecast": hourlyData,
		"daily_forecast":  dailyData,
	})
}

// PATCH /api/admin/stations/{device_id}/devices
// Updates the deployed device count for a station.
func (h *Handler) UpdateDevices(w http.ResponseWriter, r *http.Request) {
	deviceID := r.PathValue("device_id")
	if deviceID == "" {
		util.SendError(w, http.StatusBadRequest, "device_id required")
		return
	}

	var body struct {
		DevicesDeployed int `json:"devices_deployed"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		util.SendError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if err := h.adminRepo.UpdateDevicesDeployed(deviceID, body.DevicesDeployed); err != nil {
		util.SendError(w, http.StatusInternalServerError, "failed to update devices")
		return
	}

	util.SendData(w, http.StatusOK, map[string]any{"ok": true})
}

var validMLStations = map[string]bool{"Dhaka": true, "Azimpur": true, "Paltan": true, "Tungi": true}
var validScenarios  = map[string]bool{
	"outdoor_open": true, "outdoor_semi_open": true,
	"indoor_normal": true, "indoor_sealed": true, "indoor_windows_open": true,
}

// POST /api/admin/stations
// Registers a new outdoor station (called when a new contract is signed).
func (h *Handler) CreateStation(w http.ResponseWriter, r *http.Request) {
	var input repo.CreateStationInput
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		util.SendError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	input.Name     = strings.TrimSpace(input.Name)
	input.DeviceID = strings.TrimSpace(input.DeviceID)

	if input.Name == "" || input.DeviceID == "" {
		util.SendError(w, http.StatusBadRequest, "name and device_id are required")
		return
	}
	if !validMLStations[input.MLStation] {
		util.SendError(w, http.StatusBadRequest, "ml_station must be one of: Dhaka, Azimpur, Paltan, Tungi")
		return
	}
	if !validScenarios[input.Scenario] {
		input.Scenario = "outdoor_semi_open"
	}
	if input.AreaFt2 <= 0   { input.AreaFt2 = 2000 }
	if input.HeightFt <= 0  { input.HeightFt = 12 }
	if input.CadrCfm <= 0   { input.CadrCfm = 120 }

	station, err := h.adminRepo.CreateStation(input)
	if err != nil {
		if strings.Contains(err.Error(), "unique") {
			util.SendError(w, http.StatusConflict, "a station with this device_id already exists")
			return
		}
		util.SendError(w, http.StatusInternalServerError, "failed to create station")
		return
	}

	util.SendData(w, http.StatusCreated, station)
}

// DELETE /api/admin/stations/{device_id}
// Removes a station when a contract ends.
func (h *Handler) DeleteStation(w http.ResponseWriter, r *http.Request) {
	deviceID := r.PathValue("device_id")
	if deviceID == "" {
		util.SendError(w, http.StatusBadRequest, "device_id required")
		return
	}

	if err := h.adminRepo.DeleteStation(deviceID); err != nil {
		util.SendError(w, http.StatusInternalServerError, "failed to delete station")
		return
	}

	util.SendData(w, http.StatusOK, map[string]any{"ok": true})
}
