package util

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"time"
)

type MLReadingPayload struct {
	DeviceID        string  `json:"device_id"`
	Location        string  `json:"location"`
	ObservedAt      string  `json:"observed_at"`
	PM25            float64 `json:"pm2_5"`
	PM10            float64 `json:"pm10"`
	CarbonMonoxide  float64 `json:"carbon_monoxide"`
	NitrogenDioxide float64 `json:"nitrogen_dioxide"`
	SulphurDioxide  float64 `json:"sulphur_dioxide"`
	Ozone           float64 `json:"ozone"`
}

type MLClient struct {
	baseURL    string
	sensorKey  string
	readKey    string
	httpClient *http.Client
}

func NewMLClient(baseURL, sensorKey, readKey string) *MLClient {
	return &MLClient{
		baseURL:    baseURL,
		sensorKey:  sensorKey,
		readKey:    readKey,
		httpClient: &http.Client{Timeout: 15 * time.Second},
	}
}

func (c *MLClient) ForwardReading(payload MLReadingPayload) error {
	body, err := json.Marshal(payload)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(context.Background(), http.MethodPost,
		c.baseURL+"/api/v1/readings", bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-API-Key", c.sensorKey)

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("ml api %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

func (c *MLClient) FetchHourly(deviceID, mlStation string) (json.RawMessage, error) {
	q := url.Values{}
	q.Set("device_id", deviceID)
	q.Set("location", mlStation)
	return c.get(c.baseURL+"/api/v1/forecast/hourly?"+q.Encode(), c.readKey)
}

func (c *MLClient) FetchDaily(deviceID, mlStation string, days int) (json.RawMessage, error) {
	q := url.Values{}
	q.Set("device_id", deviceID)
	q.Set("location", mlStation)
	q.Set("days", strconv.Itoa(days))
	return c.get(c.baseURL+"/api/v1/forecast/daily?"+q.Encode(), c.readKey)
}

func (c *MLClient) FetchDeviceRequirement(
	deviceID, mlStation, scenario string,
	targetAQI int,
	hours, areaFt2, heightFt, cadrCfm float64,
) (json.RawMessage, error) {
	q := url.Values{}
	q.Set("device_id", deviceID)
	q.Set("location", mlStation)
	if scenario != "" {
		q.Set("scenario", scenario)
	}
	if targetAQI > 0 {
		q.Set("target_aqi", strconv.Itoa(targetAQI))
	}
	if hours > 0 {
		q.Set("hours", strconv.FormatFloat(hours, 'f', -1, 64))
	}
	if areaFt2 > 0 {
		q.Set("area_ft2", strconv.FormatFloat(areaFt2, 'f', -1, 64))
	}
	if heightFt > 0 {
		q.Set("height_ft", strconv.FormatFloat(heightFt, 'f', -1, 64))
	}
	if cadrCfm > 0 {
		q.Set("cadr_cfm", strconv.FormatFloat(cadrCfm, 'f', -1, 64))
	}
	return c.get(c.baseURL+"/api/v1/device-requirement?"+q.Encode(), c.readKey)
}

func (c *MLClient) get(url, apiKey string) (json.RawMessage, error) {
	req, err := http.NewRequestWithContext(context.Background(), http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("X-API-Key", apiKey)

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	b, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("ml api %d: %s", resp.StatusCode, string(b))
	}
	return json.RawMessage(b), nil
}
