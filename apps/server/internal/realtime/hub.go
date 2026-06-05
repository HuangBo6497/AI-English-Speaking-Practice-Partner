// realtime 包定义后续 WebSocket 通道使用的事件契约。
package realtime

import "context"

// Event 是练习房间流式更新的通用事件外壳。
type Event struct {
	Type      string `json:"type"`
	SessionID string `json:"sessionId"`
	Payload   any    `json:"payload"`
}

// Hub 描述发布/订阅行为，避免应用绑定到某一种传输实现。
type Hub interface {
	Publish(ctx context.Context, event Event) error
	Subscribe(ctx context.Context, sessionID string) (<-chan Event, error)
}
