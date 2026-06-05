package main

import (
	"log"
	"net/http"

	"ai-english-speaking-practice-partner/server/internal/api"
	"ai-english-speaking-practice-partner/server/internal/coach"
	"ai-english-speaking-practice-partner/server/internal/config"
	"ai-english-speaking-practice-partner/server/internal/scenario"
	"ai-english-speaking-practice-partner/server/internal/storage"
)

// main 负责组装仓库、能力提供方和 HTTP 路由，启动本地服务。
func main() {
	cfg := config.Load()

	scenarioRepo := scenario.NewRepository(cfg.ScenarioDir())
	sessionStore, err := storage.NewSessionStore(cfg.SessionDir())
	if err != nil {
		log.Fatalf("create session store: %v", err)
	}

	router := api.NewServer(api.Dependencies{
		Scenarios: scenarioRepo,
		Sessions:  sessionStore,
		Coach:     coach.NewRuleBasedCoach(),
	}).Routes()

	log.Printf("AI Speaking Coach server listening on http://%s", cfg.Addr())
	if err := http.ListenAndServe(cfg.Addr(), router); err != nil {
		log.Fatalf("server stopped: %v", err)
	}
}
