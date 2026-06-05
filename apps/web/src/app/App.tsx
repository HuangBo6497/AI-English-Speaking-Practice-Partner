import { NavLink, Route, Routes } from "react-router-dom";
import { ClipboardList, Globe2, History, MessageCircle } from "lucide-react";
import { useI18n } from "../features/i18n/I18nProvider";
import { HistoryPage } from "../pages/History/HistoryPage";
import { PracticeRoomPage } from "../pages/PracticeRoom/PracticeRoomPage";
import { ScenarioSelectPage } from "../pages/ScenarioSelect/ScenarioSelectPage";
import { SummaryPage } from "../pages/Summary/SummaryPage";

// 全局 App 负责应用外壳：品牌、导航、语言切换和页面路由。
export function App() {
  const { locale, t, toggleLocale } = useI18n();

  return (
    <div className="app-shell">
      <header className="top-bar">
        <NavLink to="/" className="brand" aria-label={t("nav.homeAria")}>
          <MessageCircle size={24} aria-hidden="true" />
          <span>{t("app.brand")}</span>
        </NavLink>
        <div className="top-actions">
          <nav className="top-nav" aria-label={t("nav.primary")}>
            <NavLink to="/" end>
              <ClipboardList size={18} aria-hidden="true" />
              <span>{t("nav.scenarios")}</span>
            </NavLink>
            <NavLink to="/history">
              <History size={18} aria-hidden="true" />
              <span>{t("nav.history")}</span>
            </NavLink>
          </nav>
          <button
            className="language-toggle"
            onClick={toggleLocale}
            type="button"
            aria-label={t("language.toggleAria")}
            title={t("language.toggleAria")}
          >
            <Globe2 size={18} aria-hidden="true" />
            <span>{locale === "zh-CN" ? "EN" : t("language.next")}</span>
          </button>
        </div>
      </header>

      <main className="app-main">
        <Routes>
          <Route path="/" element={<ScenarioSelectPage />} />
          <Route path="/practice/:sessionId" element={<PracticeRoomPage />} />
          <Route path="/summary/:sessionId" element={<SummaryPage />} />
          <Route path="/history" element={<HistoryPage />} />
        </Routes>
      </main>
    </div>
  );
}
