import { useState } from "react";
import "./App.css";

import Overview    from "./tabs/Overview";
import PCAAnalysis from "./tabs/PCAAnalysis";
import RiskExposure from "./tabs/RiskExposure";
import RollingPCA  from "./tabs/RollingPCA";
import { STOCKS }  from "./data/stockData";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "pca",      label: "PCA Analysis" },
  { id: "risk",     label: "Risk Exposure" },
  { id: "rolling",  label: "Rolling PCA" },
];

export default function App() {
  const [tab, setTab] = useState("overview");
  const [selected, setSelected] = useState(new Set(STOCKS));

  function toggleStock(ticker) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(ticker) && next.size > 1) next.delete(ticker);
      else next.add(ticker);
      return next;
    });
  }

  return (
    <div className="ev-root">
      <header className="ev-header">
        <div className="ev-logo">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M3 17L10 3L17 17" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M5.5 12H14.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <div className="ev-title">EigenVest Analytics</div>
          <div className="ev-sub">PCA Portfolio Intelligence · AAPL / AMZN / GM / MSFT · 2021–2022</div>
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

      {tab === "overview" && <Overview selected={selected} onToggle={toggleStock} />}
      {tab === "pca"      && <PCAAnalysis />}
      {tab === "risk"     && <RiskExposure selected={selected} />}
      {tab === "rolling"  && <RollingPCA />}
    </div>
  );
}
