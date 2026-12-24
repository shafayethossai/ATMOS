package middlewares

import (
	"crypto/subtle"
	"net/http"

	"backend/util"
)

// RequireSensorKey rejects device ingest requests that do not carry the
// configured sensor key in the X-API-Key header. If no key is configured the
// endpoint fails closed rather than accepting anonymous data.
func (m *Middlware) RequireSensorKey(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		expected := m.cnf.SensorAPIKey
		if expected == "" {
			util.SendError(w, http.StatusServiceUnavailable, "sensor ingest is not configured")
			return
		}
		got := r.Header.Get("X-API-Key")
		if got == "" || subtle.ConstantTimeCompare([]byte(got), []byte(expected)) != 1 {
			util.SendError(w, http.StatusUnauthorized, "invalid or missing API key")
			return
		}
		next.ServeHTTP(w, r)
	})
}
