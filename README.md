# AI 英语口语陪练

一款本地可启动的英语口语练习工具，面向面试、点餐、会议等真实场景，帮助用户完成多轮英语对话训练，并获得发音、流利度、语法和表达反馈。

当前版本是第一批次的产品骨架，已经可以本地运行并体验完整练习链路：选择场景、进入练习房间、输入或语音回答、获得教练回复、查看纠错反馈、生成课后总结、保存历史记录。

## 快速启动

环境要求：

| 依赖 | 版本建议 | 用途 |
| --- | --- | --- |
| Node.js | 20+ | 启动 React 前端 |
| npm | 10+ | 安装前端依赖、执行脚本 |
| Go | 1.22+ | 启动本地后端服务 |

安装依赖：

```bash
npm install
```

启动前端和后端：

```bash
npm run dev
```

浏览器打开：

```txt
http://127.0.0.1:5173
```

如果 PowerShell 无法识别 `npm`，但你的 Node 安装在 `D:\nodejs`，可以使用：

```powershell
& "D:\nodejs\npm.cmd" install
& "D:\nodejs\npm.cmd" run dev
```

单独启动后端：

```bash
npm run dev:server
```

单独启动前端：

```bash
npm run dev:web
```

## 当前功能

| 模块 | 当前能力 | 后续扩展方向 |
| --- | --- | --- |
| 场景选择 | 支持面试、点餐、会议 | 增加旅行、课堂、自定义场景 |
| 练习房间 | 文本输入、浏览器语音输入、AI 回复播放 | WebSocket 低延迟语音流 |
| 纠错反馈 | 基础语法纠错、表达建议 | 接入大模型生成精准反馈 |
| 发音评估 | 先用文本长度和节奏给基础分 | 接入真实发音评测服务 |
| 课后总结 | 综合分、分项分、亮点、改进建议 | 生成个性化训练计划 |
| 历史记录 | 本地保存练习记录 | 切换 SQLite、增加趋势图 |
| 多语言界面 | 支持中文 / 英文切换 | 根据用户偏好控制总结语言 |

## 整体架构图

```mermaid
flowchart LR
  User[用户] --> Web[React 前端]
  Web -->|HTTP API| Server[Go 本地服务]
  Web -->|浏览器能力| BrowserSpeech[Web Speech API]
  Server --> Scenario[场景模块]
  Server --> Session[会话模块]
  Server --> Coach[教练模块]
  Server --> Storage[本地存储]
  Coach --> RuleCoach[规则教练]
  Storage --> Data[(data/sessions)]
  Scenario --> ScenarioData[(data/scenarios)]
```

这个设计把页面交互和本地服务分开：前端负责体验，Go 后端负责会话、评分、纠错和数据管理。后续接真实 AI、语音识别、发音评测时，只需要替换 provider，不需要重写页面流程。

## 前端结构

```txt
apps/web/
  src/
    app/                 应用入口、路由和全局样式
    components/          通用组件，如指标条、状态提示
    features/
      i18n/              中英文切换和场景本地化
      speech/            浏览器语音识别 Hook
    pages/
      ScenarioSelect/    场景选择页
      PracticeRoom/      练习房间
      Summary/           课后总结
      History/           历史记录
    services/            API 客户端
```

前端数据流：

```mermaid
sequenceDiagram
  participant U as 用户
  participant W as React 页面
  participant A as API Client
  participant G as Go 服务

  U->>W: 选择练习场景
  W->>A: createSession(scenarioId)
  A->>G: POST /api/sessions
  G-->>A: PracticeSession
  A-->>W: 会话数据
  U->>W: 输入或语音回答
  W->>A: submitTurn(sessionId, text)
  A->>G: POST /api/sessions/{id}/turns
  G-->>A: AI 回复、纠错、评分
  A-->>W: 更新练习房间
```

## 后端结构

```txt
apps/server/
  cmd/server/main.go       服务入口
  internal/api/            HTTP 路由和 DTO
  internal/config/         环境参数读取
  internal/scenario/       场景配置加载
  internal/session/        练习会话模型
  internal/coach/          AI 教练、纠错、总结
  internal/speech/         语音 provider 接口
  internal/realtime/       实时事件接口
  internal/storage/        本地会话存储
```

后端调用链：

```mermaid
flowchart TD
  API[internal/api] --> Scenario[internal/scenario]
  API --> Store[internal/storage]
  API --> Coach[internal/coach]
  Coach --> Metrics[评分计算]
  Coach --> Correction[纠错规则]
  Store --> SessionFile[data/sessions/sessions.json]
  Scenario --> ScenarioJSON[data/scenarios/*.json]
```

## 参数架构

后端参数：

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `APP_HOST` | `127.0.0.1` | Go 服务监听地址 |
| `APP_PORT` | `8080` | Go 服务监听端口 |
| `APP_DATA_DIR` | `data` | 场景和练习记录目录 |

前端参数：

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `VITE_API_BASE` | `/api` | 前端请求后端 API 的基础路径 |
| `localStorage.ai-speaking-coach-locale` | 自动识别浏览器语言 | 保存中文 / 英文界面偏好 |

运行时端口：

| 服务 | 地址 | 说明 |
| --- | --- | --- |
| React 前端 | `http://127.0.0.1:5173` | 用户访问入口 |
| Go 后端 | `http://127.0.0.1:8080` | 本地 API 服务 |

## API 概览

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| `GET` | `/api/health` | 检查后端是否启动 |
| `GET` | `/api/scenarios` | 获取场景列表 |
| `POST` | `/api/sessions` | 创建练习会话 |
| `GET` | `/api/sessions` | 获取历史会话 |
| `GET` | `/api/sessions/{id}` | 获取单个会话 |
| `POST` | `/api/sessions/{id}/turns` | 提交一轮用户回答 |
| `POST` | `/api/sessions/{id}/summary` | 结束练习并生成总结 |

## 为什么这样设计

1. 前后端分离，便于真实交互

   口语陪练需要复杂页面状态、语音状态、字幕、反馈面板和总结展示。React 负责这些交互更合适，Go 则负责稳定的本地服务和数据管理。

2. Go 后端优先使用标准库

   第一版减少外部依赖，降低本地启动风险。后续如果需要更复杂的中间件、鉴权或 WebSocket，可以在现有包结构上扩展。

3. 场景、会话、教练、语音分模块

   这几个能力变化频率不同。场景会不断新增，会话要稳定保存，教练会从规则切换到大模型，语音会从浏览器能力升级到真实 ASR/TTS。分模块后，后续迭代不会互相牵连。

4. Provider 预留真实 AI 和语音能力

   当前 `coach` 是规则实现，`speech` 和 `realtime` 已经有接口位置。这样第一版可以跑，后续也能平滑接入大模型、实时语音流和发音评测。

5. 本地 JSON 存储先行

   比赛初期更重视可运行和可演示。JSON 便于调试和查看，后续可以替换为 SQLite，并保持 API 不变。

6. 中英文界面与英语练习内容分离

   用户可以使用中文界面理解操作和反馈，但真实对话仍围绕英语表达展开，避免把口语训练变成翻译练习。

## 验证命令

后端测试：

```bash
npm run test:server
```

前端类型检查：

```bash
npm run check
```

完整本地体验：

```bash
npm run dev
```

## PR 拆分建议

| PR | 目标 | 验证方式 |
| --- | --- | --- |
| PR 1 | 初始化 Go + React 可运行骨架 | 启动前后端，完成一轮练习 |
| PR 2 | 增加 WebSocket 实时事件通道 | 验证消息流和重连 |
| PR 3 | 优化浏览器语音输入体验 | 验证麦克风状态和字幕 |
| PR 4 | 接入大模型教练 Provider | 验证多轮对话和纠错质量 |
| PR 5 | 接入真实发音评测 Provider | 验证分项评分和总结 |
| PR 6 | 切换 SQLite 存储 | 验证历史记录持久化 |

