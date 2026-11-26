package middlewares

import (
	"backend/util"
	"context"
	"net/http"
	"strings"
)

func (m *Middlware) RequireAdmin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			util.SendError(w, http.StatusUnauthorized, "unauthorized")
			return
		}

		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || parts[0] != "Bearer" {
			util.SendError(w, http.StatusUnauthorized, "unauthorized")
			return
		}

		claims, err := util.VerifyJWT(m.cnf.SecretKey, parts[1])
		if err != nil {
			util.SendError(w, http.StatusUnauthorized, "unauthorized")
			return
		}

		if !claims.IsAdmin {
			util.SendError(w, http.StatusForbidden, "admin access required")
			return
		}

		ctx := context.WithValue(r.Context(), "userID", claims.UserID)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}
