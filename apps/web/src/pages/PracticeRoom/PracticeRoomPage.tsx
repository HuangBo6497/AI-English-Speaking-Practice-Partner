import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { PracticeSession, Scenario } from "@ai-speaking/shared";
import { ArrowLeft, LoaderCircle, Mic, Send, Square, Volume2 } from "lucide-react";
import { MetricBar } from "../../components/MetricBar";
import { StatusMessage } from "../../components/StatusMessage";
import { getScenarioCopy, localizeCoachText, useI18n } from "../../features/i18n/I18nProvider";
import { useSpeechRecognition } from "../../features/speech/useSpeechRecognition";
import { api } from "../../services/api";

// 核心练习界面：对话流、输入区和实时反馈。
export function PracticeRoomPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [draft, setDraft] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const appendSpeechText = useCallback((text: string) => {
    setDraft((current) => `${current}${current ? " " : ""}${text}`.trim());
  }, []);

  const speech = useSpeechRecognition({ onFinalText: appendSpeechText });

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    Promise.all([api.getSession(sessionId), api.listScenarios()])
      .then(([loadedSession, loadedScenarios]) => {
        setSession(loadedSession);
        setScenarios(loadedScenarios);
      })
      .catch((requestError: Error) => setError(requestError.message));
  }, [sessionId]);

  const scenario = useMemo(
    () => {
      const matched = scenarios.find((item) => item.id === session?.scenarioId);
      return matched ? getScenarioCopy(locale, matched) : undefined;
    },
    [locale, scenarios, session?.scenarioId]
  );

  function speak(text: string) {
    // 浏览器 TTS 让第一版在无外部密钥的情况下也能播放教练回复。
    if (!("speechSynthesis" in window)) {
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.96;
    window.speechSynthesis.speak(utterance);
  }

  async function submitTurn(event: FormEvent) {
    event.preventDefault();
    // 一轮回答需要等后端返回教练反馈和指标后再写入界面状态。
    const text = draft.trim();
    if (!sessionId || !text) {
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const updated = await api.submitTurn(sessionId, text);
      setSession(updated);
      setDraft("");
      const latestTurn = updated.turns[updated.turns.length - 1];
      if (latestTurn) {
        speak(latestTurn.assistantText);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t("practice.submitError"));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function completePractice() {
    // 结束练习时先生成总结再跳转，刷新页面后也能看到一致结果。
    if (!sessionId) {
      return;
    }

    setIsCompleting(true);
    try {
      await api.completeSession(sessionId);
      navigate(`/summary/${sessionId}`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t("practice.completeError"));
    } finally {
      setIsCompleting(false);
    }
  }

  if (error) {
    return <StatusMessage title={t("practice.errorTitle")} detail={error} />;
  }

  if (!session) {
    return <StatusMessage title={t("practice.loadingTitle")} detail={t("practice.loadingDetail")} />;
  }

  const latestTurn = session.turns[session.turns.length - 1];

  return (
    <section className="practice-layout">
      <div className="practice-main">
        <div className="room-header">
          <button className="icon-action" onClick={() => navigate("/")} type="button" aria-label={t("practice.backAria")}>
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
          <div>
            <p className="eyebrow">{scenario?.level ?? t("practice.defaultLevel")}</p>
            <h1>{scenario?.title ?? session.scenarioTitle}</h1>
          </div>
          <button className="secondary-action" onClick={completePractice} disabled={isCompleting} type="button">
            {isCompleting ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <Square size={18} aria-hidden="true" />}
            <span>{t("practice.finish")}</span>
          </button>
        </div>

        <div className="dialogue-stream" aria-live="polite">
          {session.turns.length === 0 && scenario ? (
            <article className="message message--assistant">
              <div className="message__speaker">{scenario.coachRole}</div>
              <p>{scenario.openingLine}</p>
              <button className="ghost-action" onClick={() => speak(scenario.openingLine)} type="button">
                <Volume2 size={17} aria-hidden="true" />
                <span>{t("practice.play")}</span>
              </button>
            </article>
          ) : null}

          {session.turns.map((turn) => (
            <div className="turn-pair" key={turn.id}>
              <article className="message message--user">
                <div className="message__speaker">{t("practice.you")}</div>
                <p>{turn.userText}</p>
              </article>
              <article className="message message--assistant">
                <div className="message__speaker">{scenario?.coachRole ?? t("practice.coach")}</div>
                <p>{turn.assistantText}</p>
                <button className="ghost-action" onClick={() => speak(turn.assistantText)} type="button">
                  <Volume2 size={17} aria-hidden="true" />
                  <span>{t("practice.play")}</span>
                </button>
              </article>
            </div>
          ))}
        </div>

        <form className="composer" onSubmit={submitTurn}>
          <div className="composer__field">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={t("practice.placeholder")}
              rows={3}
            />
            {speech.interimText ? <span className="interim-text">{speech.interimText}</span> : null}
          </div>
          <div className="composer__actions">
            <button
              className={`icon-action ${speech.isListening ? "icon-action--active" : ""}`}
              disabled={!speech.isSupported}
              onClick={speech.isListening ? speech.stop : speech.start}
              type="button"
              aria-label={speech.isListening ? t("practice.stopMicAria") : t("practice.startMicAria")}
            >
              {speech.isListening ? <Square size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
            </button>
            <button className="primary-action" disabled={isSubmitting || !draft.trim()} type="submit">
              {isSubmitting ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
              <span>{t("practice.send")}</span>
            </button>
          </div>
        </form>
        {speech.error ? <p className="inline-alert">{speech.error}</p> : null}
      </div>

      <aside className="practice-side">
        <div className="tool-panel">
          <h2>{t("practice.metrics")}</h2>
          <MetricBar label={t("metric.overall")} value={session.metrics.overallScore} tone="blue" />
          <MetricBar label={t("metric.pronunciation")} value={session.metrics.pronunciationScore} tone="green" />
          <MetricBar label={t("metric.fluency")} value={session.metrics.fluencyScore} tone="amber" />
          <MetricBar label={t("metric.grammar")} value={session.metrics.grammarScore} tone="red" />
        </div>

        <div className="tool-panel">
          <h2>{t("practice.liveFeedback")}</h2>
          {!latestTurn ? (
            <p className="muted-text">{t("practice.feedbackEmpty")}</p>
          ) : (
            <div className="feedback-list">
              {latestTurn.corrections.map((item) => (
                <article className="feedback-item" key={`${item.original}-${item.suggestion}`}>
                  <strong>{item.suggestion}</strong>
                  <span>{localizeCoachText(locale, item.explanation)}</span>
                </article>
              ))}
              {latestTurn.expressionTips.map((item) => (
                <article className="feedback-item" key={`${item.original}-${item.suggestion}`}>
                  <strong>{item.suggestion}</strong>
                  <span>{localizeCoachText(locale, item.reason)}</span>
                </article>
              ))}
              {latestTurn.corrections.length === 0 && latestTurn.expressionTips.length === 0 ? (
                <p className="muted-text">{t("practice.noCorrection")}</p>
              ) : null}
            </div>
          )}
        </div>

        {scenario ? (
          <div className="tool-panel">
            <h2>{t("practice.phraseBank")}</h2>
            <div className="phrase-list">
              {scenario.suggestedPhrases.map((phrase) => (
                <button className="phrase-chip" key={phrase} onClick={() => setDraft(phrase)} type="button">
                  {phrase}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </aside>
    </section>
  );
}
