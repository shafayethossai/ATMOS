package admin

import (
	"backend/config"
	"backend/repo"
	"backend/rest/middlewares"
	"backend/util"
)

type Handler struct {
	cnf          *config.Config
	adminRepo    repo.AdminRepo
	forecastRepo repo.ForecastRepo
	mlClient     *util.MLClient
	middlewares  *middlewares.Middlware
}

func NewHandler(
	cnf *config.Config,
	adminRepo repo.AdminRepo,
	forecastRepo repo.ForecastRepo,
	mlClient *util.MLClient,
	mw *middlewares.Middlware,
) *Handler {
	return &Handler{
		cnf:          cnf,
		adminRepo:    adminRepo,
		forecastRepo: forecastRepo,
		mlClient:     mlClient,
		middlewares:  mw,
	}
}
