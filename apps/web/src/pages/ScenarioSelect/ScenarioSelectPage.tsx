import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Scenario } from "@ai-speaking/shared";
import { ArrowRight, BriefcaseBusiness, LoaderCircle, Users, UtensilsCrossed } from "lucide-react";
import { StatusMessage } from "../../components/StatusMessage";
import { getScenarioCopy, useI18n } from "../../features/i18n/I18nProvider";
import { api } from "../../services/api";

const scenarioIcons = {
  interview: BriefcaseBusiness,
  restaurant: UtensilsCrossed,
  meeting: Users
};

// 产品首屏：选择口语场景并创建练习会话。
export function ScenarioSelectPage() {
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [selectedID, setSelectedID] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listScenarios()
      .then((items) => {
        setScenarios(items);
        setSelectedID(items[0]?.id ?? "");
      })
      .catch((requestError: Error) => setError(requestError.message))
      .finally(() => setIsLoading(false));
  }, []);

  const selectedScenario = useMemo(
    () => scenarios.map((scenario) => getScenarioCopy(locale, scenario)).find((scenario) => scenario.id === selectedID),
    [locale, scenarios, selectedID]
  );

  const localizedScenarios = useMemo(
    () => scenarios.map((scenario) => getScenarioCopy(locale, scenario)),
    [locale, scenarios]
  );

  async function startPractice() {
    // 会话创建由后端负责，保证历史记录和评分指标只有一个可信来源。
    if (!selectedScenario) {
      return;
    }

    setIsCreating(true);
    setError(null);
    try {
      const session = await api.createSession(selectedScenario.id);
      navigate(`/practice/${session.id}`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t("scenario.createError"));
    } finally {
      setIsCreating(false);
    }
  }

  if (isLoading) {
    return <StatusMessage title={t("scenario.loadingTitle")} detail={t("scenario.loadingDetail")} />;
  }

  if (error) {
    return <StatusMessage title={t("scenario.errorTitle")} detail={error} />;
  }

  return (
    <section className="scenario-layout">
      <div className="section-heading">
        <p className="eyebrow">{t("scenario.eyebrow")}</p>
        <h1>{t("scenario.heading")}</h1>
      </div>

      <div className="scenario-grid">
        {localizedScenarios.map((scenario) => {
          const Icon = scenarioIcons[scenario.id as keyof typeof scenarioIcons] ?? Users;
          const isSelected = scenario.id === selectedID;

          return (
            <button
              className={`scenario-card ${isSelected ? "scenario-card--selected" : ""}`}
              key={scenario.id}
              onClick={() => setSelectedID(scenario.id)}
              type="button"
            >
              <span className="scenario-card__icon" aria-hidden="true">
                <Icon size={24} />
              </span>
              <span className="scenario-card__body">
                <span className="scenario-card__meta">{scenario.level}</span>
                <strong>{scenario.title}</strong>
                <span>{scenario.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      {selectedScenario ? (
        <div className="scenario-detail">
          <div>
            <p className="eyebrow">{selectedScenario.coachRole} x {selectedScenario.userRole}</p>
            <h2>{selectedScenario.title}</h2>
            <p>{selectedScenario.openingLine}</p>
          </div>

          <div className="pill-row" aria-label={t("scenario.goalsAria")}>
            {selectedScenario.goals.map((goal) => (
              <span className="pill" key={goal}>
                {goal}
              </span>
            ))}
          </div>

          <button className="primary-action" onClick={startPractice} disabled={isCreating} type="button">
            {isCreating ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
            <span>{isCreating ? t("scenario.starting") : t("scenario.start")}</span>
          </button>
        </div>
      ) : null}
    </section>
  );
}
