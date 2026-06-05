package api

import (
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

// writeJSON 统一各处理器的 JSON 响应编码。
func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func withCORS(next http.Handler) http.Handler {
	// 开发环境中 Vite 和 Go 服务运行在不同本地端口。
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		next.ServeHTTP(w, r)
	})
}

func newID(prefix string) string {
	// 对本地优先的会话记录来说，时间戳 ID 已经足够。
	return fmt.Sprintf("%s_%d", prefix, time.Now().UTC().UnixNano())
}
