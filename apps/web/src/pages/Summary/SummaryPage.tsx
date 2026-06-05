import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { PracticeSession } from "@ai-speaking/shared";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { MetricBar } from "../../components/MetricBar";
import { StatusMessage } from "../../components/StatusMessage";
import { getScenarioTitle, localizeCoachText, useI18n } from "../../features/i18n/I18nProvider";
import { api } from "../../services/api";

// 课后报告：展示评分、亮点、改进重点和下一步练习。
export function SummaryPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    api
      .getSession(sessionId)
      .then((loadedSession) => {
        if (loadedSession.summary || loadedSession.status === "completed") {
          setSession(loadedSession);
          return loadedSession;
        }
        // 用户直接访问总结页时，按需生成总结。
        return api.completeSession(sessionId).then((completed) => {
          setSession(completed);
          return completed;
        });
      })
      .catch((requestError: Error) => setError(requestError.message));
  }, [sessionId]);

  if (error) {
    return <StatusMessage title={t("summary.errorTitle")} detail={error} />;
  }

  if (!session) {
    return <StatusMessage title={t("summary.loadingTitle")} detail={t("summary.loadingDetail")} />;
  }

  const summary = session.summary;
  const scenarioTitle = getScenarioTitle(locale, session.scenarioId, session.scenarioTitle);

  return (
    <section className="summary-layout">
      <div className="summary-header">
        <button className="icon-action" onClick={() => navigate("/history")} type="button" aria-label={t("summary.backAria")}>
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
        <div>
          <p className="eyebrow">{scenarioTitle}</p>
          <h1>{t("summary.heading")}</h1>
        </div>
        <Link className="secondary-action" to="/">
          <RotateCcw size={18} aria-hidden="true" />
          <span>{t("summary.newSession")}</span>
        </Link>
      </div>

      <div className="summary-grid">
        <div className="score-panel">
          <span className="score-panel__number">{session.metrics.overallScore}</span>
          <span className="score-panel__label">{t("summary.overallScore")}</span>
        </div>

        <div className="tool-panel">
          <h2>{t("summary.skillBreakdown")}</h2>
          <MetricBar label={t("metric.pronunciation")} value={session.metrics.pronunciationScore} tone="green" />
          <MetricBar label={t("metric.fluency")} value={session.metrics.fluencyScore} tone="amber" />
          <MetricBar label={t("metric.grammar")} value={session.metrics.grammarScore} tone="red" />
          <MetricBar label={t("metric.expression")} value={session.metrics.expressionScore} tone="blue" />
        </div>

        <div className="tool-panel">
          <h2>{t("summary.strengths")}</h2>
          <ul className="clean-list">
            {(summary?.strengths ?? []).map((item) => (
              <li key={item}>{localizeCoachText(locale, item)}</li>
            ))}
          </ul>
        </div>

        <div className="tool-panel">
          <h2>{t("summary.focusAreas")}</h2>
          <ul className="clean-list">
            {(summary?.focusAreas ?? []).map((item) => (
              <li key={item}>{localizeCoachText(locale, item)}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="tool-panel">
        <h2>{t("summary.nextPractice")}</h2>
        <div className="next-practice">
          <strong>{summary?.recommendedDrill ? localizeCoachText(locale, summary.recommendedDrill) : t("summary.fallbackDrill")}</strong>
          <ul className="clean-list">
            {(summary?.nextPractice ?? []).map((item) => (
              <li key={item}>{localizeCoachText(locale, item)}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
