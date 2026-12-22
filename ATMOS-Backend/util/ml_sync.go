package util

import (
	"log"
	"time"

	"backend/repo"
)

var syncTargets = []struct{ deviceID, mlStation string }{
	{"device1", "Tungi"},
	{"device1", "Dhaka"},
	{"device1", "Paltan"},
	{"device1", "Azimpur"},
}

// StartMLSync starts a background goroutine that fetches forecasts from the ML API
// every 30 minutes and stores them in the forecast cache tables.
func StartMLSync(client *MLClient, forecastRepo repo.ForecastRepo, adminRepo repo.AdminRepo) {
	go func() {
		runSync(client, forecastRepo, adminRepo)
		ticker := time.NewTicker(30 * time.Minute)
		for range ticker.C {
			runSync(client, forecastRepo, adminRepo)
		}
	}()
}

func runSync(client *MLClient, forecastRepo repo.ForecastRepo, adminRepo repo.AdminRepo) {
	type target struct{ deviceID, mlStation string }
	seen := make(map[target]bool)
	targets := make([]target, 0, len(syncTargets))
	for _, t := range syncTargets {
		key := target{t.deviceID, t.mlStation}
		if !seen[key] {
			seen[key] = true
			targets = append(targets, key)
		}
	}
	if adminRepo != nil {
		if stations, err := adminRepo.ListStations(); err == nil {
			for _, s := range stations {
				key := target{s.DeviceID, s.MLStation}
				if !seen[key] {
					seen[key] = true
					targets = append(targets, key)
				}
			}
		}
	}

	for _, t := range targets {
		hourly, err := client.FetchHourly(t.deviceID, t.mlStation)
		if err != nil {
			log.Printf("ml_sync: hourly %s/%s: %v", t.deviceID, t.mlStation, err)
		} else if err := forecastRepo.UpsertHourlyForecast(t.deviceID, t.mlStation, hourly); err != nil {
			log.Printf("ml_sync: store hourly %s/%s: %v", t.deviceID, t.mlStation, err)
		}

		daily, err := client.FetchDaily(t.deviceID, t.mlStation, 30)
		if err != nil {
			log.Printf("ml_sync: daily %s/%s: %v", t.deviceID, t.mlStation, err)
		} else if err := forecastRepo.UpsertDailyForecast(t.deviceID, t.mlStation, daily); err != nil {
			log.Printf("ml_sync: store daily %s/%s: %v", t.deviceID, t.mlStation, err)
		}
	}
	log.Printf("ml_sync: completed at %s", time.Now().Format(time.RFC3339))
}
