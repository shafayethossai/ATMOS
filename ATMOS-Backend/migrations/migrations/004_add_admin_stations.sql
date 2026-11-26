-- +migrate Up

CREATE TABLE admin_stations (
    id               BIGSERIAL     PRIMARY KEY,
    name             VARCHAR(100)  NOT NULL,
    device_id        VARCHAR(50)   NOT NULL UNIQUE,
    ml_station       VARCHAR(100)  NOT NULL,
    scenario         VARCHAR(50)   NOT NULL DEFAULT 'outdoor_semi_open',
    area_ft2         FLOAT         NOT NULL DEFAULT 2000,
    height_ft        FLOAT         NOT NULL DEFAULT 12,
    cadr_cfm         FLOAT         NOT NULL DEFAULT 120,
    devices_deployed INT           NOT NULL DEFAULT 0,
    created_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_admin_stations_device ON admin_stations (device_id);
