// 供 React 前端使用的共享 API 契约。
// 后端 Go 模型会保持相同 JSON 字段，确保前后端传输格式稳定。
export type ScoreDimension = {
  id: string;
  label: string;
  description: string;
};

export type Scenario = {
  id: string;
  order: number;
  title: string;
  description: string;
  level: string;
  coachRole: string;
  userRole: string;
  openingLine: string;
  goals: string[];
  suggestedPhrases: string[];
  scoreDimensions: ScoreDimension[];
};

export type SessionStatus = "active" | "completed";

export type Correction = {
  type: string;
  original: string;
  suggestion: string;
  explanation: string;
  timing: string;
};

export type ExpressionTip = {
  original: string;
  suggestion: string;
  reason: string;
};

export type PronunciationAssessment = {
  clarityScore: number;
  fluencyScore: number;
  pace: string;
  highlights: string[];
};

export type DialogueTurn = {
  id: string;
  userText: string;
  assistantText: string;
  corrections: Correction[];
  expressionTips: ExpressionTip[];
  pronunciation: PronunciationAssessment;
  createdAt: string;
  responseLatencyMs: number;
};

export type AggregateMetrics = {
  overallScore: number;
  pronunciationScore: number;
  fluencyScore: number;
  grammarScore: number;
  expressionScore: number;
  turnCount: number;
};

export type SessionSummary = {
  overallScore: number;
  strengths: string[];
  focusAreas: string[];
  nextPractice: string[];
  recommendedDrill: string;
};

export type PracticeSession = {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  status: SessionStatus;
  startedAt: string;
  completedAt?: string;
  turns: DialogueTurn[];
  summary?: SessionSummary;
  metrics: AggregateMetrics;
};
