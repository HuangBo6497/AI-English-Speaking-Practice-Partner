import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { PracticeSession } from "@ai-speaking/shared";
import { ArrowRight, CalendarClock } from "lucide-react";
import { StatusMessage } from "../../components/StatusMessage";
import { getScenarioTitle, useI18n } from "../../features/i18n/I18nProvider";
import { api } from "../../services/api";

// 本地练习记录浏览页，数据来自后端会话存储。
export function HistoryPage() {
  const { locale, t } = useI18n();
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listSessions()
      .then(setSessions)
      .catch((requestError: Error) => setError(requestError.message))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return <StatusMessage title={t("history.loadingTitle")} detail={t("history.loadingDetail")} />;
  }

  if (error) {
    return <StatusMessage title={t("history.errorTitle")} detail={error} />;
  }

  return (
    <section className="history-layout">
      <div className="section-heading">
        <p className="eyebrow">{t("history.eyebrow")}</p>
        <h1>{t("history.heading")}</h1>
      </div>

      {sessions.length === 0 ? (
        <StatusMessage title={t("history.emptyTitle")} detail={t("history.emptyDetail")} />
      ) : (
        <div className="history-list">
          {sessions.map((session) => {
            const title = getScenarioTitle(locale, session.scenarioId, session.scenarioTitle);

            return (
              <article className="history-item" key={session.id}>
                <div className="history-item__icon" aria-hidden="true">
                  <CalendarClock size={20} />
                </div>
                <div className="history-item__body">
                  <strong>{title}</strong>
                  <span>{new Date(session.startedAt).toLocaleString(locale)}</span>
                </div>
                <div className="history-item__score">{session.metrics.overallScore || "-"}</div>
                <Link className="icon-action" to={`/summary/${session.id}`} aria-label={t("history.openSummaryAria", { title })}>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
