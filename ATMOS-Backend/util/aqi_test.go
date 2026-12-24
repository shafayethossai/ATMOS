package util

import "testing"

func TestCalculateAQIUsesMaximumSubIndex(t *testing.T) {
	result := CalculateAQI(20, 100, 5, 80, 0)

	if result.AQI != 133 {
		t.Fatalf("AQI = %d, want 133", result.AQI)
	}
	if result.Level != "Sensitive Groups" {
		t.Fatalf("level = %q, want Sensitive Groups", result.Level)
	}
	if result.CriticalPollutant != "O3" {
		t.Fatalf("critical pollutant = %q, want O3", result.CriticalPollutant)
	}
}

func TestCalculateAQITruncatesAndCapsConcentrations(t *testing.T) {
	result := CalculateAQI(12.09, 54.9, 4.49, 54.9, 0)
	if result.SubPM25 != 50 || result.SubPM10 != 50 || result.SubCO != 50 || result.SubO3 != 50 {
		t.Fatalf("sub-indices = (%d, %d, %d, %d), want all 50", result.SubPM25, result.SubPM10, result.SubCO, result.SubO3)
	}

	result = CalculateAQI(501, 0, 0, 0, 0)
	if result.AQI != 500 || result.Level != "Hazardous" {
		t.Fatalf("AQI/level = %d/%q, want 500/Hazardous", result.AQI, result.Level)
	}
}

func TestSensorConversionsHandleInvalidVoltages(t *testing.T) {
	for _, convert := range []func(float64) float64{MQ7ToCOPPM, MQ131ToO3PPB, MG811ToCO2PPM} {
		if value := convert(0); value != 0 {
			t.Fatalf("conversion at zero voltage = %v, want 0", value)
		}
	}
	if value := MQ7ToCOPPM(4.999); value > 999.999 {
		t.Fatalf("CO conversion = %v, exceeds sensor_readings.co precision", value)
	}
	if value := MQ131ToO3PPB(4.999); value > 99999.99 {
		t.Fatalf("O3 conversion = %v, exceeds sensor_readings.o3 precision", value)
	}
}

func TestOzoneAQI(t *testing.T) {
	cases := []struct {
		ppb  float64
		want int
	}{
		{0, 0},
		{40, 37},
		{60, 67},
		{150, 247},
		{200, 300},
		{201, 301}, // no drop above 200 ppb
		{281, 341}, // reported bug: previously 42 "Good"
		{600, 500},
		{700, 500},
	}
	for _, c := range cases {
		if got := interpolateAQI(c.ppb, o3Breakpoints); got != c.want {
			t.Errorf("O3 %v ppb = %d, want %d", c.ppb, got, c.want)
		}
	}
}

func TestOzoneAQIMonotonic(t *testing.T) {
	prev := 0
	for ppb := 0; ppb <= 700; ppb++ {
		got := interpolateAQI(float64(ppb), o3Breakpoints)
		if got < prev {
			t.Fatalf("O3 AQI dropped at %d ppb: %d < %d", ppb, got, prev)
		}
		prev = got
	}
}

func TestCalculateAQIHighOzoneHazardous(t *testing.T) {
	r := CalculateAQI(10, 20, 0.5, 281, 10)
	if r.CriticalPollutant != "O3" || r.AQI != 341 || r.Level != "Hazardous" {
		t.Fatalf("281 ppb O3: got AQI %d %q critical %q", r.AQI, r.Level, r.CriticalPollutant)
	}
}
