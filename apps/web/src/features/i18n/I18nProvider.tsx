import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import type { Scenario } from "@ai-speaking/shared";

// 第一版先保持较小的语言集合，便于稳定交付。
export type Locale = "zh-CN" | "en-US";

type ScenarioLocaleCopy = {
  title: string;
  description: string;
  level: string;
  coachRole: string;
  userRole: string;
  goals: readonly string[];
};

const STORAGE_KEY = "ai-speaking-coach-locale";

const messages = {
  "en-US": {
    "app.brand": "AI Speaking Coach",
    "nav.scenarios": "Scenarios",
    "nav.history": "History",
    "nav.primary": "Primary navigation",
    "nav.homeAria": "AI Speaking Coach home",
    "language.toggleAria": "Switch language",
    "language.next": "中文",
    "scenario.loadingTitle": "Loading scenarios",
    "scenario.loadingDetail": "Connecting to the local Go service.",
    "scenario.errorTitle": "Could not load scenarios",
    "scenario.eyebrow": "Local practice workspace",
    "scenario.heading": "Choose a conversation scene",
    "scenario.goalsAria": "Practice goals",
    "scenario.start": "Start Practice",
    "scenario.starting": "Starting",
    "scenario.createError": "Failed to create session",
    "practice.errorTitle": "Practice room error",
    "practice.loadingTitle": "Loading practice room",
    "practice.loadingDetail": "Preparing the local session.",
    "practice.backAria": "Back to scenarios",
    "practice.defaultLevel": "Practice",
    "practice.finish": "Finish",
    "practice.play": "Play",
    "practice.you": "You",
    "practice.coach": "Coach",
    "practice.placeholder": "Type your answer or use the microphone",
    "practice.stopMicAria": "Stop microphone",
    "practice.startMicAria": "Start microphone",
    "practice.send": "Send",
    "practice.submitError": "Failed to submit turn",
    "practice.completeError": "Failed to complete session",
    "practice.metrics": "Session Metrics",
    "practice.liveFeedback": "Live Feedback",
    "practice.feedbackEmpty": "Feedback will appear after your first answer.",
    "practice.noCorrection": "No urgent correction for this turn.",
    "practice.phraseBank": "Phrase Bank",
    "metric.overall": "Overall",
    "metric.pronunciation": "Pronunciation",
    "metric.fluency": "Fluency",
    "metric.grammar": "Grammar",
    "metric.expression": "Expression",
    "summary.errorTitle": "Summary error",
    "summary.loadingTitle": "Preparing summary",
    "summary.loadingDetail": "Calculating your practice metrics.",
    "summary.backAria": "Back to history",
    "summary.heading": "Practice Summary",
    "summary.newSession": "New Session",
    "summary.overallScore": "Overall score",
    "summary.skillBreakdown": "Skill Breakdown",
    "summary.strengths": "Strengths",
    "summary.focusAreas": "Focus Areas",
    "summary.nextPractice": "Next Practice",
    "summary.fallbackDrill": "Repeat your strongest answer with one extra detail.",
    "history.loadingTitle": "Loading history",
    "history.loadingDetail": "Reading saved local sessions.",
    "history.errorTitle": "History error",
    "history.eyebrow": "Local records",
    "history.heading": "Practice History",
    "history.emptyTitle": "No sessions yet",
    "history.emptyDetail": "Start a scenario to create your first record.",
    "history.openSummaryAria": "Open {title} summary"
  },
  "zh-CN": {
    "app.brand": "AI 英语口语陪练",
    "nav.scenarios": "场景",
    "nav.history": "历史",
    "nav.primary": "主导航",
    "nav.homeAria": "返回 AI 英语口语陪练首页",
    "language.toggleAria": "切换语言",
    "language.next": "EN",
    "scenario.loadingTitle": "正在加载场景",
    "scenario.loadingDetail": "正在连接本地 Go 服务。",
    "scenario.errorTitle": "场景加载失败",
    "scenario.eyebrow": "本地口语训练工作台",
    "scenario.heading": "选择一个对话场景",
    "scenario.goalsAria": "练习目标",
    "scenario.start": "开始练习",
    "scenario.starting": "启动中",
    "scenario.createError": "创建练习会话失败",
    "practice.errorTitle": "练习房间异常",
    "practice.loadingTitle": "正在加载练习房间",
    "practice.loadingDetail": "正在准备本地练习会话。",
    "practice.backAria": "返回场景选择",
    "practice.defaultLevel": "练习",
    "practice.finish": "结束",
    "practice.play": "播放",
    "practice.you": "我",
    "practice.coach": "教练",
    "practice.placeholder": "输入回答，或使用麦克风说英语",
    "practice.stopMicAria": "停止麦克风",
    "practice.startMicAria": "开启麦克风",
    "practice.send": "发送",
    "practice.submitError": "提交本轮回答失败",
    "practice.completeError": "结束练习失败",
    "practice.metrics": "会话指标",
    "practice.liveFeedback": "实时反馈",
    "practice.feedbackEmpty": "完成第一句回答后，这里会展示反馈。",
    "practice.noCorrection": "本轮没有需要立即修正的问题。",
    "practice.phraseBank": "表达库",
    "metric.overall": "综合",
    "metric.pronunciation": "发音",
    "metric.fluency": "流利度",
    "metric.grammar": "语法",
    "metric.expression": "表达",
    "summary.errorTitle": "总结加载异常",
    "summary.loadingTitle": "正在生成总结",
    "summary.loadingDetail": "正在计算本次练习指标。",
    "summary.backAria": "返回历史记录",
    "summary.heading": "课后总结",
    "summary.newSession": "新练习",
    "summary.overallScore": "综合得分",
    "summary.skillBreakdown": "能力拆解",
    "summary.strengths": "表现亮点",
    "summary.focusAreas": "重点改进",
    "summary.nextPractice": "下一步练习",
    "summary.fallbackDrill": "复述本次最好的回答，并额外补充一个细节。",
    "history.loadingTitle": "正在加载历史",
    "history.loadingDetail": "正在读取本地练习记录。",
    "history.errorTitle": "历史记录异常",
    "history.eyebrow": "本地记录",
    "history.heading": "练习历史",
    "history.emptyTitle": "暂无练习记录",
    "history.emptyDetail": "选择一个场景开始练习后，这里会生成记录。",
    "history.openSummaryAria": "打开 {title} 的总结"
  }
} as const;

// 场景文案在前端本地化，后端继续保持基于 ID 的稳定数据结构。
const scenarioCopies: Record<Locale, Record<string, ScenarioLocaleCopy>> = {
  "en-US": {
    interview: {
      title: "Job Interview",
      description: "Practice answering interview questions with clear examples, measurable impact, and confident follow-ups.",
      level: "Intermediate",
      coachRole: "Hiring manager",
      userRole: "Candidate",
      goals: ["Answer with a clear structure", "Give examples with measurable results", "Ask one thoughtful follow-up question"]
    },
    restaurant: {
      title: "Restaurant Ordering",
      description: "Practice ordering food, asking for recommendations, handling preferences, and confirming details.",
      level: "Beginner",
      coachRole: "Server",
      userRole: "Customer",
      goals: ["Order politely", "Ask about ingredients or recommendations", "Confirm the final order"]
    },
    meeting: {
      title: "Team Meeting",
      description: "Practice sharing updates, clarifying blockers, proposing next steps, and aligning with teammates.",
      level: "Upper intermediate",
      coachRole: "Meeting facilitator",
      userRole: "Team member",
      goals: ["Summarize progress clearly", "Explain blockers without overexplaining", "Propose a concrete next step"]
    }
  },
  "zh-CN": {
    interview: {
      title: "面试训练",
      description: "练习用清晰结构回答面试问题，补充具体案例、量化结果和自信追问。",
      level: "中级",
      coachRole: "招聘经理",
      userRole: "候选人",
      goals: ["用清晰结构回答", "提供可量化结果的案例", "提出一个有价值的追问"]
    },
    restaurant: {
      title: "餐厅点餐",
      description: "练习点餐、询问推荐、表达口味偏好，并确认订单细节。",
      level: "初级",
      coachRole: "服务员",
      userRole: "顾客",
      goals: ["礼貌点餐", "询问食材或推荐", "确认最终订单"]
    },
    meeting: {
      title: "团队会议",
      description: "练习汇报进展、说明阻塞、提出下一步行动，并和团队达成共识。",
      level: "中高级",
      coachRole: "会议主持人",
      userRole: "团队成员",
      goals: ["清楚总结进展", "简洁说明阻塞", "提出具体下一步"]
    }
  }
};

const coachCopy = {
  "Use 'agree' as a verb without 'am'.": "agree 是动词，不需要和 am 连用。",
  "'Discuss' already includes the idea of talking about a topic.": "discuss 已经包含“讨论某个话题”的含义，后面不需要 about。",
  "'Better' is already comparative.": "better 已经是比较级，不需要再加 more。",
  "A slightly longer answer gives the other speaker enough context.": "稍微展开回答，可以给对方更完整的语境。",
  "Interview answers become stronger when they include evidence.": "面试回答加入具体证据会更有说服力。",
  "You kept the conversation moving across multiple turns.": "你能让对话持续推进，没有停留在单句回答。",
  "You used scenario-relevant vocabulary instead of generic short answers.": "你使用了贴合场景的表达，而不是泛泛的短回答。",
  "Review recurring grammar patterns before the next round.": "下一轮前可以先复盘反复出现的语法问题。",
  "Use complete answers with one clear example.": "回答时尽量使用完整句，并补充一个清晰案例。",
  "Try to reduce pauses before important nouns and verbs.": "在关键名词和动词前，尝试减少停顿。",
  "Repeat the best answer from this session out loud three times.": "把本次最好的回答大声复述三遍。",
  "Record one longer answer with a clear beginning, detail, and closing sentence.": "录制一个更长回答，包含开头、细节和结尾句。",
  "Two-minute role-play: answer, clarify, and ask one follow-up question.": "两分钟角色扮演：回答、澄清，并提出一个追问。"
} as const;

type MessageKey = keyof (typeof messages)["en-US"];
type MessageValues = Record<string, string | number>;

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: (key: MessageKey, values?: MessageValues) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => readInitialLocale());

  useEffect(() => {
    // 把界面语言作为本地偏好保存，并同步到浏览器语言属性。
    localStorage.setItem(STORAGE_KEY, locale);
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    function setLocale(nextLocale: Locale) {
      setLocaleState(nextLocale);
    }

    function toggleLocale() {
      setLocale(locale === "zh-CN" ? "en-US" : "zh-CN");
    }

    function t(key: MessageKey, values?: MessageValues) {
      const template = messages[locale][key] ?? messages["en-US"][key] ?? key;
      return interpolate(template, values);
    }

    return { locale, setLocale, toggleLocale, t };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return context;
}

export function getScenarioCopy(locale: Locale, scenario: Scenario): Scenario {
  // 保留 openingLine 和 suggestedPhrases 等后端字段，确保英语练习内容不被界面语言影响。
  const copy = getScenarioLocaleCopy(locale, scenario.id);
  if (!copy) {
    return scenario;
  }

  return {
    ...scenario,
    title: copy.title,
    description: copy.description,
    level: copy.level,
    coachRole: copy.coachRole,
    userRole: copy.userRole,
    goals: [...copy.goals]
  };
}

export function getScenarioTitle(locale: Locale, scenarioID: string, fallback: string) {
  return getScenarioLocaleCopy(locale, scenarioID)?.title ?? fallback;
}

export function localizeCoachText(locale: Locale, text: string) {
  // 只翻译教练解释和总结文案，AI 对话本身仍保留英语训练语境。
  if (locale !== "zh-CN") {
    return text;
  }
  return coachCopy[text as keyof typeof coachCopy] ?? text;
}

function getScenarioLocaleCopy(locale: Locale, scenarioID: string) {
  return scenarioCopies[locale][scenarioID];
}

function readInitialLocale(): Locale {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "zh-CN" || stored === "en-US") {
    return stored;
  }

  return navigator.language.toLowerCase().startsWith("zh") ? "zh-CN" : "en-US";
}

function interpolate(template: string, values?: MessageValues) {
  if (!values) {
    return template;
  }

  return Object.entries(values).reduce((result, [key, value]) => result.split(`{${key}}`).join(String(value)), template);
}
