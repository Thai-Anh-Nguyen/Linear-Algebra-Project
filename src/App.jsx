import { useState } from "react";
import "./App.css";

import Portfolio   from "./tabs/Portfolio";
import Overview    from "./tabs/Overview";
import PCAAnalysis from "./tabs/PCAAnalysis";
import { useData } from "./context/DataContext";

const TABS = [
  { id: "overview",  label: "Input Data" },
  { id: "pca",       label: "PCA Results" },
  { id: "portfolio", label: "Portfolio" },
];

export default function App() {
  const [tab, setTab] = useState("portfolio");
  const { data } = useData();
  const { STOCKS, PCA_SCORES } = data;

  const subtitle = STOCKS.length > 0
    ? `PCA Analytics · ${STOCKS.join(" / ")} · ${PCA_SCORES?.[0]?.date?.split('-')[0] || ''}`
    : "EigenVest Analytics";

  return (
    <div className="ev-root">
      <header className="ev-header">
        <div className="ev-logo">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M3 17L10 3L17 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M5.5 12H14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <div className="ev-title">EigenVest Analytics</div>
          <div className="ev-sub">{subtitle}</div>
        </div>
      </header>

      <nav className="ev-tabs">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            className={`ev-tab ${tab === id ? "active" : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "overview"  && <Overview />}
      {tab === "pca"       && <PCAAnalysis />}
      {tab === "portfolio" && <Portfolio />}
    </div>
  );
}
