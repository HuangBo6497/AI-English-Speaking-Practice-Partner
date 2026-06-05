// api 包对外暴露 React 前端使用的 HTTP 契约。
package api

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"time"

	"ai-english-speaking-practice-partner/server/internal/coach"
	"ai-english-speaking-practice-partner/server/internal/scenario"
	"ai-english-speaking-practice-partner/server/internal/session"
	"ai-english-speaking-practice-partner/server/internal/storage"
)

type ScenarioRepository interface {
	List(ctx context.Context) ([]scenario.Scenario, error)
	Get(ctx context.Context, id string) (scenario.Scenario, error)
}

type SessionStore interface {
	List(ctx context.Context) ([]session.PracticeSession, error)
	Get(ctx context.Context, id string) (session.PracticeSession, error)
	Save(ctx context.Context, item session.PracticeSession) error
}

type Coach interface {
	Respond(ctx context.Context, sc scenario.Scenario, current session.PracticeSession, userText string) (coach.TurnResult, error)
	Summarize(ctx context.Context, sc scenario.Scenario, current session.PracticeSession) (session.SessionSummary, error)
}

// Dependencies 让路由依赖保持显式，方便测试和替换实现。
type Dependencies struct {
	Scenarios ScenarioRepository
	Sessions  SessionStore
	Coach     Coach
}

// Server 持有 HTTP 处理器，并把领域逻辑委托给注入的依赖。
type Server struct {
	deps Dependencies
}

func NewServer(deps Dependencies) *Server {
	return &Server{deps: deps}
}

// Routes 返回本地 API 路由，并为 Vite 开发服务启用 CORS。
func (s *Server) Routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/health", s.handleHealth)
	mux.HandleFunc("/api/scenarios", s.handleScenarios)
	mux.HandleFunc("/api/sessions", s.handleSessions)
	mux.HandleFunc("/api/sessions/", s.handleSessionByID)

	return withCORS(mux)
}

func (s *Server) handleHealth(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{
		"status": "ok",
		"app":    "ai-speaking-coach",
	})
}

func (s *Server) handleScenarios(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	items, err := s.deps.Scenarios.List(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (s *Server) handleSessions(w http.ResponseWriter, r *http.Request) {
	switch r.Method {
	case http.MethodGet:
		items, err := s.deps.Sessions.List(r.Context())
		if err != nil {
			writeError(w, http.StatusInternalServerError, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"items": items})
	case http.MethodPost:
		var input createSessionRequest
		if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
			writeError(w, http.StatusBadRequest, "invalid json body")
			return
		}
		if strings.TrimSpace(input.ScenarioID) == "" {
			writeError(w, http.StatusBadRequest, "scenarioId is required")
			return
		}

		sc, err := s.deps.Scenarios.Get(r.Context(), input.ScenarioID)
		if err != nil {
			status := http.StatusInternalServerError
			if errors.Is(err, scenario.ErrNotFound) {
				status = http.StatusNotFound
			}
			writeError(w, status, err.Error())
			return
		}

		item := session.PracticeSession{
			ID:            newID("session"),
			ScenarioID:    sc.ID,
			ScenarioTitle: sc.Title,
			Status:        session.StatusActive,
			StartedAt:     time.Now().UTC(),
			Turns:         []session.DialogueTurn{},
			Metrics:       session.AggregateMetrics{},
		}

		if err := s.deps.Sessions.Save(r.Context(), item); err != nil {
			writeError(w, http.StatusInternalServerError, err.Error())
			return
		}

		writeJSON(w, http.StatusCreated, item)
	default:
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
	}
}

func (s *Server) handleSessionByID(w http.ResponseWriter, r *http.Request) {
	// 在这里解析嵌套会话路由，保持标准库路由器足够简单。
	parts := strings.Split(strings.TrimPrefix(r.URL.Path, "/api/sessions/"), "/")
	if len(parts) == 0 || parts[0] == "" {
		writeError(w, http.StatusNotFound, "session id is required")
		return
	}

	sessionID := parts[0]

	if len(parts) == 1 {
		s.handleSessionDetail(w, r, sessionID)
		return
	}

	switch parts[1] {
	case "turns":
		s.handleSessionTurns(w, r, sessionID)
	case "summary":
		s.handleSessionSummary(w, r, sessionID)
	default:
		writeError(w, http.StatusNotFound, "route not found")
	}
}

func (s *Server) handleSessionDetail(w http.ResponseWriter, r *http.Request, sessionID string) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	item, err := s.deps.Sessions.Get(r.Context(), sessionID)
	if err != nil {
		writeSessionLookupError(w, err)
		return
	}

	writeJSON(w, http.StatusOK, item)
}

func (s *Server) handleSessionTurns(w http.ResponseWriter, r *http.Request, sessionID string) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	var input submitTurnRequest
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		writeError(w, http.StatusBadRequest, "invalid json body")
		return
	}

	userText := strings.TrimSpace(input.Text)
	if userText == "" {
		writeError(w, http.StatusBadRequest, "text is required")
		return
	}

	item, err := s.deps.Sessions.Get(r.Context(), sessionID)
	if err != nil {
		writeSessionLookupError(w, err)
		return
	}
	if item.Status == session.StatusCompleted {
		writeError(w, http.StatusConflict, "session is already completed")
		return
	}

	sc, err := s.deps.Scenarios.Get(r.Context(), item.ScenarioID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}

	result, err := s.deps.Coach.Respond(r.Context(), sc, item, userText)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}

	turn := session.DialogueTurn{
		ID:                newID("turn"),
		UserText:          userText,
		AssistantText:     result.AssistantText,
		Corrections:       result.Corrections,
		ExpressionTips:    result.ExpressionTips,
		Pronunciation:     result.Pronunciation,
		CreatedAt:         time.Now().UTC(),
		ResponseLatencyMS: result.ResponseLatencyMS,
	}

	item.Turns = append(item.Turns, turn)
	// 每轮回答后重新计算聚合指标，让前端可以立即刷新评分。
	item.Metrics = coach.CalculateMetrics(item.Turns)

	if err := s.deps.Sessions.Save(r.Context(), item); err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"turn":    turn,
		"session": item,
	})
}

func (s *Server) handleSessionSummary(w http.ResponseWriter, r *http.Request, sessionID string) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	item, err := s.deps.Sessions.Get(r.Context(), sessionID)
	if err != nil {
		writeSessionLookupError(w, err)
		return
	}

	sc, err := s.deps.Scenarios.Get(r.Context(), item.ScenarioID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}

	summary, err := s.deps.Coach.Summarize(r.Context(), sc, item)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}

	now := time.Now().UTC()
	item.Status = session.StatusCompleted
	item.CompletedAt = &now
	item.Summary = &summary
	item.Metrics = coach.CalculateMetrics(item.Turns)
	if summary.OverallScore > 0 {
		item.Metrics.OverallScore = summary.OverallScore
	}

	if err := s.deps.Sessions.Save(r.Context(), item); err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}

	writeJSON(w, http.StatusOK, item)
}

func writeSessionLookupError(w http.ResponseWriter, err error) {
	if errors.Is(err, storage.ErrSessionNotFound) {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	writeError(w, http.StatusInternalServerError, err.Error())
}
