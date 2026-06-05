// api 包的 DTO 描述 HTTP 处理器接收的请求体结构。
package api

// createSessionRequest 用于用户开始某个场景时创建会话。
type createSessionRequest struct {
	ScenarioID string `json:"scenarioId"`
}

// submitTurnRequest 用于练习房间提交一轮用户回答。
type submitTurnRequest struct {
	Text string `json:"text"`
}
