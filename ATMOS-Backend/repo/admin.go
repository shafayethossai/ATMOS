package repo

import (
	"database/sql"
	"time"

	"github.com/jmoiron/sqlx"
)

type AdminStation struct {
	ID              int64     `db:"id"               json:"id"`
	Name            string    `db:"name"             json:"name"`
	DeviceID        string    `db:"device_id"        json:"device_id"`
	MLStation       string    `db:"ml_station"       json:"ml_station"`
	Scenario        string    `db:"scenario"         json:"scenario"`
	AreaFt2         float64   `db:"area_ft2"         json:"area_ft2"`
	HeightFt        float64   `db:"height_ft"        json:"height_ft"`
	CadrCfm         float64   `db:"cadr_cfm"         json:"cadr_cfm"`
	DevicesDeployed int       `db:"devices_deployed" json:"devices_deployed"`
	CreatedAt       time.Time `db:"created_at"       json:"created_at"`
}

type CreateStationInput struct {
	Name            string  `json:"name"`
	DeviceID        string  `json:"device_id"`
	MLStation       string  `json:"ml_station"`
	Scenario        string  `json:"scenario"`
	AreaFt2         float64 `json:"area_ft2"`
	HeightFt        float64 `json:"height_ft"`
	CadrCfm         float64 `json:"cadr_cfm"`
	DevicesDeployed int     `json:"devices_deployed"`
}

type AdminRepo interface {
	ListStations() ([]AdminStation, error)
	GetStation(deviceID string) (*AdminStation, error)
	CreateStation(input CreateStationInput) (*AdminStation, error)
	DeleteStation(deviceID string) error
	UpdateDevicesDeployed(deviceID string, count int) error
}

type adminRepo struct {
	db *sqlx.DB
}

func NewAdminRepo(db *sqlx.DB) AdminRepo {
	return &adminRepo{db: db}
}

func (r *adminRepo) ListStations() ([]AdminStation, error) {
	var stations []AdminStation
	err := r.db.Select(&stations, `SELECT * FROM admin_stations ORDER BY name ASC`)
	return stations, err
}

func (r *adminRepo) GetStation(deviceID string) (*AdminStation, error) {
	var s AdminStation
	err := r.db.Get(&s, `SELECT * FROM admin_stations WHERE device_id = $1`, deviceID)
	if err != nil {
		return nil, err
	}
	return &s, nil
}

func (r *adminRepo) CreateStation(input CreateStationInput) (*AdminStation, error) {
	var s AdminStation
	err := r.db.Get(&s, `
		INSERT INTO admin_stations (name, device_id, ml_station, scenario, area_ft2, height_ft, cadr_cfm, devices_deployed)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING *`,
		input.Name, input.DeviceID, input.MLStation, input.Scenario,
		input.AreaFt2, input.HeightFt, input.CadrCfm, input.DevicesDeployed,
	)
	return &s, err
}

func (r *adminRepo) DeleteStation(deviceID string) error {
	_, err := r.db.Exec(`DELETE FROM admin_stations WHERE device_id = $1`, deviceID)
	return err
}

func (r *adminRepo) UpdateDevicesDeployed(deviceID string, count int) error {
	res, err := r.db.Exec(
		`UPDATE admin_stations SET devices_deployed = $1 WHERE device_id = $2`,
		count, deviceID,
	)
	if err != nil {
		return err
	}
	if n, err := res.RowsAffected(); err == nil && n == 0 {
		return sql.ErrNoRows
	}
	return nil
}
