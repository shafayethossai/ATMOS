package admin

import (
	"database/sql"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"
	"sync"

	"backend/repo"
	"backend/util"
)

func hourlyHasCurrent(raw json.RawMessage) bool {
	if len(raw) == 0 {
		return false
	}
	var fc map[string]any
	if json.Unmarshal(raw, &fc) != nil {
		return false
	}
	cur, ok := fc["current"].(map[string]any)
	if !ok || cur == nil {
		return false
	}
	_, hasAQI := cur["aqi"].(float64)
	return hasAQI
}

func hourlyIsOK(raw json.RawMessage) bool {
	if len(raw) == 0 {
		return false
	}
	var obj struct {
		Status string `json:"status"`
	}
	return json.Unmarshal(raw, &obj) == nil && obj.Status == "ok"
}

func dailyHasForecast(raw json.RawMessage) bool {
	if len(raw) == 0 {
		return false
	}
	var obj struct {
		Forecast []json.RawMessage `json:"forecast"`
	}
	return json.Unmarshal(raw, &obj) == nil && len(obj.Forecast) > 0
}

// resolveStationHourly returns the best available hourly forecast for a station,
// preferring the station's own device_id (cache → live ML API) and falling back
// to "device1" for the same ml_station if the device has no history yet.
func (h *Handler) resolveStationHourly(deviceID, mlStation string) (json.RawMessage, string) {
	if cached, err := h.forecastRepo.GetLatestHourlyForecast(deviceID, mlStation); err == nil && hourlyIsOK(cached) {
		return cached, deviceID
	}
	if h.mlClient != nil {
		if live, err := h.mlClient.FetchHourly(deviceID, mlStation); err == nil {
			_ = h.forecastRepo.UpsertHourlyForecast(deviceID, mlStation, live)
			if hourlyIsOK(live) || hourlyHasCurrent(live) {
				return live, deviceID
			}
		}
	}
	if deviceID != "device1" {
		if cached, err := h.forecastRepo.GetLatestHourlyForecast("device1", mlStation); err == nil && hourlyIsOK(cached) {
			return cached, "device1"
		}
		if h.mlClient != nil {
			if live, err := h.mlClient.FetchHourly("device1", mlStation); err == nil {
				_ = h.forecastRepo.UpsertHourlyForecast("device1", mlStation, live)
				return live, "device1"
			}
		}
	}
	cached, _ := h.forecastRepo.GetLatestHourlyForecast(deviceID, mlStation)
	return cached, deviceID
}

func (h *Handler) resolveStationDaily(deviceID, mlStation string) json.RawMessage {
	if cached, err := h.forecastRepo.GetLatestDailyForecast(deviceID, mlStation); err == nil && dailyHasForecast(cached) {
		return cached
	}
	if h.mlClient != nil {
		if live, err := h.mlClient.FetchDaily(deviceID, mlStation, 30); err == nil {
			_ = h.forecastRepo.UpsertDailyForecast(deviceID, mlStation, live)
			if dailyHasForecast(live) {
				return live
			}
		}
	}
	if deviceID != "device1" {
		if cached, err := h.forecastRepo.GetLatestDailyForecast("device1", mlStation); err == nil && dailyHasForecast(cached) {
			return cached
		}
		if h.mlClient != nil {
			if live, err := h.mlClient.FetchDaily("device1", mlStation, 30); err == nil {
				_ = h.forecastRepo.UpsertDailyForecast("device1", mlStation, live)
				return live
			}
		}
	}
	cached, _ := h.forecastRepo.GetLatestDailyForecast(deviceID, mlStation)
	return cached
}

// GET /api/admin/stations
// Returns all admin stations with latest AQI from forecast cache / live ML API.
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

		payload, _ := h.resolveStationHourly(s.DeviceID, s.MLStation)
		if payload != nil {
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
// Returns station detail with latest hourly + daily forecasts and real ML device requirements.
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

	hourly, effectiveDeviceID := h.resolveStationHourly(station.DeviceID, station.MLStation)
	daily := h.resolveStationDaily(station.DeviceID, station.MLStation)

	var req150Raw, req100Raw json.RawMessage
	if h.mlClient != nil {
		var wg sync.WaitGroup
		wg.Add(2)
		go func() {
			defer wg.Done()
			res, mlErr := h.mlClient.FetchDeviceRequirement(
				effectiveDeviceID, station.MLStation, station.Scenario,
				150, 24, station.AreaFt2, station.HeightFt, station.CadrCfm,
			)
			if mlErr != nil {
				log.Printf("admin: device-requirement(150) %s/%s: %v", effectiveDeviceID, station.MLStation, mlErr)
				return
			}
			req150Raw = res
		}()
		go func() {
			defer wg.Done()
			res, mlErr := h.mlClient.FetchDeviceRequirement(
				effectiveDeviceID, station.MLStation, station.Scenario,
				100, 24, station.AreaFt2, station.HeightFt, station.CadrCfm,
			)
			if mlErr != nil {
				log.Printf("admin: device-requirement(100) %s/%s: %v", effectiveDeviceID, station.MLStation, mlErr)
				return
			}
			req100Raw = res
		}()
		wg.Wait()
	}

	var hourlyData, dailyData, req150Data, req100Data any
	if hourly != nil {
		json.Unmarshal(hourly, &hourlyData) //nolint:errcheck
	}
	if daily != nil {
		json.Unmarshal(daily, &dailyData) //nolint:errcheck
	}
	if req150Raw != nil {
		json.Unmarshal(req150Raw, &req150Data) //nolint:errcheck
	}
	if req100Raw != nil {
		json.Unmarshal(req100Raw, &req100Data) //nolint:errcheck
	}

	util.SendData(w, http.StatusOK, map[string]any{
		"station":                station,
		"hourly_forecast":        hourlyData,
		"daily_forecast":         dailyData,
		"device_requirement_150": req150Data,
		"device_requirement_100": req100Data,
	})
}

// GET /api/admin/stations/{device_id}/device-requirement
// Calls the ML API /api/v1/device-requirement directly for a station.
func (h *Handler) GetDeviceRequirement(w http.ResponseWriter, r *http.Request) {
	if h.mlClient == nil {
		util.SendError(w, http.StatusServiceUnavailable, "ML API is not configured")
		return
	}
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

	q := r.URL.Query()
	targetAQI := 150
	if v, err := strconv.Atoi(q.Get("target_aqi")); err == nil && v > 0 {
		targetAQI = v
	}
	hours := 24.0
	if v, err := strconv.ParseFloat(q.Get("hours"), 64); err == nil && v > 0 {
		hours = v
	}
	scenario := station.Scenario
	if s := q.Get("scenario"); validScenarios[s] {
		scenario = s
	}
	areaFt2 := station.AreaFt2
	if v, err := strconv.ParseFloat(q.Get("area_ft2"), 64); err == nil && v > 0 {
		areaFt2 = v
	}
	heightFt := station.HeightFt
	if v, err := strconv.ParseFloat(q.Get("height_ft"), 64); err == nil && v > 0 {
		heightFt = v
	}
	cadrCfm := station.CadrCfm
	if v, err := strconv.ParseFloat(q.Get("cadr_cfm"), 64); err == nil && v > 0 {
		cadrCfm = v
	}

	_, effectiveDeviceID := h.resolveStationHourly(station.DeviceID, station.MLStation)
	payload, err := h.mlClient.FetchDeviceRequirement(
		effectiveDeviceID, station.MLStation, scenario,
		targetAQI, hours, areaFt2, heightFt, cadrCfm,
	)
	if err != nil {
		util.SendError(w, http.StatusBadGateway, "failed to fetch device requirement from ML API")
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	w.Write(payload) //nolint:errcheck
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
		DevicesDeployed *int `json:"devices_deployed"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		util.SendError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if body.DevicesDeployed == nil {
		util.SendError(w, http.StatusBadRequest, "devices_deployed is required")
		return
	}
	if *body.DevicesDeployed < 0 || *body.DevicesDeployed > maxDevicesDeployed {
		util.SendError(w, http.StatusBadRequest, "devices_deployed must be between 0 and 10000")
		return
	}

	if err := h.adminRepo.UpdateDevicesDeployed(deviceID, *body.DevicesDeployed); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			util.SendError(w, http.StatusNotFound, "station not found")
			return
		}
		util.SendError(w, http.StatusInternalServerError, "failed to update devices")
		return
	}

	util.SendData(w, http.StatusOK, map[string]any{"ok": true})
}

const maxDevicesDeployed = 10000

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
	if input.DevicesDeployed < 0 || input.DevicesDeployed > maxDevicesDeployed {
		util.SendError(w, http.StatusBadRequest, "devices_deployed must be between 0 and 10000")
		return
	}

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
