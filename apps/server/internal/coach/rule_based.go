// coach 包包含 API 层使用的口语教练能力。
package coach

import (
	"context"
	"strings"
	"time"

	"ai-english-speaking-practice-partner/server/internal/scenario"
	"ai-english-speaking-practice-partner/server/internal/session"
)

type RuleBasedCoach struct{}

// TurnResult 是用户提交一轮回答后，教练返回的结果。
type TurnResult struct {
	AssistantText     string
	Corrections       []session.Correction
	ExpressionTips    []session.ExpressionTip
	Pronunciation     session.PronunciationAssessment
	ResponseLatencyMS int
}

// NewRuleBasedCoach 返回无需外部密钥的规则教练，便于本地演示和测试。
func NewRuleBasedCoach() *RuleBasedCoach {
	return &RuleBasedCoach{}
}

func (c *RuleBasedCoach) Respond(ctx context.Context, sc scenario.Scenario, current session.PracticeSession, userText string) (TurnResult, error) {
	// 规则教练保证第一版在没有外部 AI 密钥时也能完整运行。
	start := time.Now()

	select {
	case <-ctx.Done():
		return TurnResult{}, ctx.Err()
	default:
	}

	corrections := detectCorrections(userText)
	tips := detectExpressionTips(userText, sc)

	return TurnResult{
		AssistantText:     buildReply(sc, current, userText),
		Corrections:       corrections,
		ExpressionTips:    tips,
		Pronunciation:     assessPronunciation(userText),
		ResponseLatencyMS: int(time.Since(start).Milliseconds()),
	}, nil
}

func (c *RuleBasedCoach) Summarize(ctx context.Context, sc scenario.Scenario, current session.PracticeSession) (session.SessionSummary, error) {
	select {
	case <-ctx.Done():
		return session.SessionSummary{}, ctx.Err()
	default:
	}

	metrics := calculateMetrics(current.Turns)
	focusAreas := []string{"Use complete answers with one clear example.", "Try to reduce pauses before important nouns and verbs."}
	if metrics.GrammarScore < 82 {
		focusAreas = append([]string{"Review recurring grammar patterns before the next round."}, focusAreas...)
	}

	return session.SessionSummary{
		OverallScore: metrics.OverallScore,
		Strengths: []string{
			"You kept the conversation moving across multiple turns.",
			"You used scenario-relevant vocabulary instead of generic short answers.",
		},
		FocusAreas: focusAreas,
		NextPractice: []string{
			"Repeat the best answer from this session out loud three times.",
			"Record one longer answer with a clear beginning, detail, and closing sentence.",
		},
		RecommendedDrill: "Two-minute role-play: answer, clarify, and ask one follow-up question.",
	}, nil
}

// CalculateMetrics 在每轮保存后为 API 层计算聚合评分。
func CalculateMetrics(turns []session.DialogueTurn) session.AggregateMetrics {
	return calculateMetrics(turns)
}

func buildReply(sc scenario.Scenario, current session.PracticeSession, userText string) string {
	trimmed := strings.TrimSpace(userText)
	if trimmed == "" {
		return sc.OpeningLine
	}

	switch sc.ID {
	case "interview":
		if len(current.Turns) == 0 {
			return "Good start. Can you give me one specific example that shows this skill in action?"
		}
		return "Thanks. What was the result, and how would you measure your impact?"
	case "restaurant":
		if strings.Contains(strings.ToLower(trimmed), "recommend") {
			return "I recommend the grilled salmon today. Would you like it with soup or salad?"
		}
		return "Sure. Would you like anything to drink, or should I place the order now?"
	case "meeting":
		if len(current.Turns) == 0 {
			return "That is clear. Could you add one reason and one next step for the team?"
		}
		return "Understood. Who should own the next action, and when should we check progress?"
	default:
		return "I understand. Could you say that again with one more detail?"
	}
}

func detectCorrections(text string) []session.Correction {
	// 在接入大模型 provider 前，纠错规则保持小而明确。
	lower := strings.ToLower(text)
	rules := []session.Correction{
		{
			Type:        "grammar",
			Original:    "I am agree",
			Suggestion:  "I agree",
			Explanation: "Use 'agree' as a verb without 'am'.",
			Timing:      "after_turn",
		},
		{
			Type:        "grammar",
			Original:    "discuss about",
			Suggestion:  "discuss",
			Explanation: "'Discuss' already includes the idea of talking about a topic.",
			Timing:      "after_turn",
		},
		{
			Type:        "expression",
			Original:    "more better",
			Suggestion:  "better",
			Explanation: "'Better' is already comparative.",
			Timing:      "after_turn",
		},
	}

	found := make([]session.Correction, 0)
	for _, rule := range rules {
		if strings.Contains(lower, strings.ToLower(rule.Original)) {
			found = append(found, rule)
		}
	}
	return found
}

func detectExpressionTips(text string, sc scenario.Scenario) []session.ExpressionTip {
	words := strings.Fields(text)
	tips := make([]session.ExpressionTip, 0, 2)

	if len(words) > 0 && len(words) < 6 {
		tips = append(tips, session.ExpressionTip{
			Original:   text,
			Suggestion: text + " because it helps me communicate the main point clearly.",
			Reason:     "A slightly longer answer gives the other speaker enough context.",
		})
	}

	if sc.ID == "interview" && !strings.Contains(strings.ToLower(text), "example") {
		tips = append(tips, session.ExpressionTip{
			Original:   text,
			Suggestion: "For example, in my last project, I...",
			Reason:     "Interview answers become stronger when they include evidence.",
		})
	}

	return tips
}

func assessPronunciation(text string) session.PronunciationAssessment {
	// 占位评分先模拟最终数据结构，后续可接入真实发音评测。
	wordCount := len(strings.Fields(text))
	clarity := clamp(72+wordCount, 72, 94)
	fluency := clamp(70+wordCount/2, 70, 92)
	pace := "steady"
	if wordCount < 5 {
		pace = "short"
	}
	if wordCount > 28 {
		pace = "fast"
	}

	return session.PronunciationAssessment{
		ClarityScore: clarity,
		FluencyScore: fluency,
		Pace:         pace,
		Highlights: []string{
			"Keep final consonants crisp.",
			"Pause briefly before the key phrase.",
		},
	}
}

func calculateMetrics(turns []session.DialogueTurn) session.AggregateMetrics {
	if len(turns) == 0 {
		return session.AggregateMetrics{
			OverallScore:       0,
			PronunciationScore: 0,
			FluencyScore:       0,
			GrammarScore:       0,
			ExpressionScore:    0,
			TurnCount:          0,
		}
	}

	pronunciation := 0
	fluency := 0
	corrections := 0
	tips := 0

	for _, turn := range turns {
		pronunciation += turn.Pronunciation.ClarityScore
		fluency += turn.Pronunciation.FluencyScore
		corrections += len(turn.Corrections)
		tips += len(turn.ExpressionTips)
	}

	count := len(turns)
	grammar := clamp(96-corrections*7, 55, 96)
	expression := clamp(92-tips*4, 58, 94)
	pronunciationScore := pronunciation / count
	fluencyScore := fluency / count
	overall := (pronunciationScore + fluencyScore + grammar + expression) / 4

	return session.AggregateMetrics{
		OverallScore:       overall,
		PronunciationScore: pronunciationScore,
		FluencyScore:       fluencyScore,
		GrammarScore:       grammar,
		ExpressionScore:    expression,
		TurnCount:          count,
	}
}

func clamp(value int, minValue int, maxValue int) int {
	if value < minValue {
		return minValue
	}
	if value > maxValue {
		return maxValue
	}
	return value
}
