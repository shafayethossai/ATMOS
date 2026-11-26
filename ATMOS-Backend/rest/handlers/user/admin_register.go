package user

import (
	"encoding/json"
	"net/http"
	"strings"

	"backend/util"
)

type adminRegisterRequest struct {
	Name        string `json:"name"`
	Email       string `json:"email"`
	Password    string `json:"password"`
	AdminSecret string `json:"admin_secret"`
}

func (h *Handler) AdminRegister(w http.ResponseWriter, r *http.Request) {
	var req adminRegisterRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		util.SendError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	req.Name  = strings.TrimSpace(req.Name)
	req.Email = strings.TrimSpace(req.Email)

	if req.Name == "" || req.Email == "" || req.Password == "" {
		util.SendError(w, http.StatusBadRequest, "name, email, and password are required")
		return
	}
	if len(req.Password) < 6 {
		util.SendError(w, http.StatusBadRequest, "password must be at least 6 characters")
		return
	}
	if req.AdminSecret != h.cnf.AdminSecret {
		util.SendError(w, http.StatusForbidden, "invalid admin secret")
		return
	}

	// Check if email already exists
	if _, err := h.userRepo.FindByEmail(req.Email); err == nil {
		util.SendError(w, http.StatusConflict, "an account with this email already exists")
		return
	}

	hash, err := util.HashPassword(req.Password)
	if err != nil {
		util.SendError(w, http.StatusInternalServerError, "failed to process password")
		return
	}

	user, err := h.userRepo.CreateAdminUser(req.Name, req.Email, hash)
	if err != nil {
		util.SendError(w, http.StatusInternalServerError, "failed to create admin account")
		return
	}

	token, err := util.CreateJWT(h.cnf.SecretKey, util.CustomClaims{
		UserID:  user.ID,
		Name:    user.Name,
		Email:   user.Email,
		IsAdmin: true,
	})
	if err != nil {
		util.SendError(w, http.StatusInternalServerError, "failed to generate token")
		return
	}

	util.SendData(w, http.StatusCreated, map[string]any{
		"token": token,
		"user": map[string]any{
			"id":       user.ID,
			"name":     user.Name,
			"email":    user.Email,
			"is_admin": true,
		},
	})
}
