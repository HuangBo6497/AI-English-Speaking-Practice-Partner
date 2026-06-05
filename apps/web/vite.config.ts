import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// 开发环境下，Vite 会把 API 请求代理到本地 Go 服务。
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8080",
        changeOrigin: true
      }
    }
  }
});
