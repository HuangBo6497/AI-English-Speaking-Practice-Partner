// speech 包定义可替换的语音服务契约。
package speech

import "context"

// TranscriptResult 是语音转文本 provider 的标准化输出。
type TranscriptResult struct {
	Text       string  `json:"text"`
	Confidence float64 `json:"confidence"`
}

// PronunciationResult 是发音评测 provider 的标准化输出。
type PronunciationResult struct {
	ClarityScore int      `json:"clarityScore"`
	FluencyScore int      `json:"fluencyScore"`
	Highlights   []string `json:"highlights"`
}

// Provider 可由浏览器、模拟实现、本地模型或云端语音服务实现。
type Provider interface {
	Transcribe(ctx context.Context, audio []byte) (TranscriptResult, error)
	AssessPronunciation(ctx context.Context, audio []byte, transcript string) (PronunciationResult, error)
	Synthesize(ctx context.Context, text string) ([]byte, error)
}
