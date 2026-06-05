// session 包定义一次完整口语练习的领域模型。
package session

import "time"

// Status 表示用户是否还能继续向会话追加对话轮次。
type Status string

const (
	StatusActive    Status = "active"
	StatusCompleted Status = "completed"
)

// PracticeSession 是保存到本地的会话聚合，用于历史记录和课后总结。
type PracticeSession struct {
	ID            string           `json:"id"`
	ScenarioID    string           `json:"scenarioId"`
	ScenarioTitle string           `json:"scenarioTitle"`
	Status        Status           `json:"status"`
	StartedAt     time.Time        `json:"startedAt"`
	CompletedAt   *time.Time       `json:"completedAt,omitempty"`
	Turns         []DialogueTurn   `json:"turns"`
	Summary       *SessionSummary  `json:"summary,omitempty"`
	Metrics       AggregateMetrics `json:"metrics"`
}

// DialogueTurn 保存一轮用户回答、教练回复和反馈结果。
type DialogueTurn struct {
	ID                string                  `json:"id"`
	UserText          string                  `json:"userText"`
	AssistantText     string                  `json:"assistantText"`
	Corrections       []Correction            `json:"corrections"`
	ExpressionTips    []ExpressionTip         `json:"expressionTips"`
	Pronunciation     PronunciationAssessment `json:"pronunciation"`
	CreatedAt         time.Time               `json:"createdAt"`
	ResponseLatencyMS int                     `json:"responseLatencyMs"`
}

// Correction 记录单轮回答中的语法或表达纠错。
type Correction struct {
	Type        string `json:"type"`
	Original    string `json:"original"`
	Suggestion  string `json:"suggestion"`
	Explanation string `json:"explanation"`
	Timing      string `json:"timing"`
}

// ExpressionTip 给出更自然的表达建议。
type ExpressionTip struct {
	Original   string `json:"original"`
	Suggestion string `json:"suggestion"`
	Reason     string `json:"reason"`
}

// PronunciationAssessment 保持 provider 形状，方便后续替换为真实发音评测。
type PronunciationAssessment struct {
	ClarityScore int      `json:"clarityScore"`
	FluencyScore int      `json:"fluencyScore"`
	Pace         string   `json:"pace"`
	Highlights   []string `json:"highlights"`
}

// AggregateMetrics 为练习房间和总结页的评分条提供数据。
type AggregateMetrics struct {
	OverallScore       int `json:"overallScore"`
	PronunciationScore int `json:"pronunciationScore"`
	FluencyScore       int `json:"fluencyScore"`
	GrammarScore       int `json:"grammarScore"`
	ExpressionScore    int `json:"expressionScore"`
	TurnCount          int `json:"turnCount"`
}

// SessionSummary 在用户结束练习时生成课后总结。
type SessionSummary struct {
	OverallScore     int      `json:"overallScore"`
	Strengths        []string `json:"strengths"`
	FocusAreas       []string `json:"focusAreas"`
	NextPractice     []string `json:"nextPractice"`
	RecommendedDrill string   `json:"recommendedDrill"`
}
