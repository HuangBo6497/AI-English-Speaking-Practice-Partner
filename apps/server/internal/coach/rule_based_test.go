package coach

import (
	"context"
	"testing"

	"ai-english-speaking-practice-partner/server/internal/scenario"
	"ai-english-speaking-practice-partner/server/internal/session"
)

// 规则教练应能在同一句回答中捕获多个已知错误模式。
func TestRuleBasedCoachDetectsGrammarCorrection(t *testing.T) {
	coach := NewRuleBasedCoach()
	result, err := coach.Respond(context.Background(), scenario.Scenario{ID: "meeting"}, session.PracticeSession{}, "I am agree we should discuss about budget")
	if err != nil {
		t.Fatalf("Respond returned error: %v", err)
	}

	if len(result.Corrections) != 2 {
		t.Fatalf("expected 2 corrections, got %d", len(result.Corrections))
	}
}

// 空会话需要返回确定的零分，便于前端展示初始状态。
func TestCalculateMetricsHandlesEmptyTurns(t *testing.T) {
	metrics := CalculateMetrics(nil)
	if metrics.OverallScore != 0 {
		t.Fatalf("expected empty score to be 0, got %d", metrics.OverallScore)
	}
}
