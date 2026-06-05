import type { PracticeSession, Scenario } from "@ai-speaking/shared";

const API_BASE = import.meta.env.VITE_API_BASE ?? "/api";

// 列表响应结构与 Go 服务端列表接口保持一致。
type ListResponse<T> = {
  items: T[];
};

type TurnResponse = {
  session: PracticeSession;
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // 统一封装 fetch 行为，避免各页面重复处理请求错误。
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, payload?.error ?? "Request failed");
  }

  return payload as T;
}

export const api = {
  health() {
    return request<{ status: string }>("/health");
  },

  async listScenarios() {
    const result = await request<ListResponse<Scenario>>("/scenarios");
    return result.items;
  },

  createSession(scenarioId: string) {
    return request<PracticeSession>("/sessions", {
      method: "POST",
      body: JSON.stringify({ scenarioId })
    });
  },

  async listSessions() {
    const result = await request<ListResponse<PracticeSession>>("/sessions");
    return result.items;
  },

  getSession(sessionId: string) {
    return request<PracticeSession>(`/sessions/${sessionId}`);
  },

  async submitTurn(sessionId: string, text: string) {
    const result = await request<TurnResponse>(`/sessions/${sessionId}/turns`, {
      method: "POST",
      body: JSON.stringify({ text })
    });
    return result.session;
  },

  completeSession(sessionId: string) {
    return request<PracticeSession>(`/sessions/${sessionId}/summary`, {
      method: "POST",
      body: JSON.stringify({})
    });
  }
};
