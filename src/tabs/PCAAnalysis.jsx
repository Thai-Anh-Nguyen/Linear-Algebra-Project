import { useState } from "react";
import VarianceBars from "../components/VarianceBars";
import LoadingsChart from "../components/LoadingsChart";
import ScatterPlot from "../components/ScatterPlot";
import MetricCard from "../components/MetricCard";
import { PCA_RESULTS } from "../data/stockData";

const PC_LABELS = [
  "PC1 — Market factor (AAPL / AMZN / MSFT move together)",
  "PC2 — GM-specific factor (0.99 loading; fully idiosyncratic)",
  "PC3 — AMZN vs. AAPL / MSFT contrast",
  "PC4 — Residual",
];

export default function PCAAnalysis() {
  const [activePC, setActivePC] = useState(0);
  const ev = PCA_RESULTS.explainedVariance;

  return (
    <div>
      <div className="metrics-row">
        <MetricCard label="PC1 explained" value={`${(ev[0] * 100).toFixed(1)}%`} sub="Market factor" color="green" />
        <MetricCard label="PC2 explained" value={`${(ev[1] * 100).toFixed(1)}%`} sub="GM factor" color="green" />
        <MetricCard label="PC1+PC2 cumulative" value={`${((ev[0] + ev[1]) * 100).toFixed(1)}%`} sub="Two components" />
        <MetricCard label="Dimensionality" value="4 → 2" sub="80.7% variance retained" color="green" />
      </div>

      <div className="chart-row">
        <div className="chart-card">
          <h3>Explained variance per component</h3>
          <VarianceBars />
        </div>

        <div className="chart-card">
          <h3>PC scores scatter · PC1 vs PC2 (daily returns)</h3>
          <ScatterPlot />
        </div>
      </div>

      <div className="chart-card" style={{ marginBottom: "1.5rem" }}>
        <div className="loadings-header">
          <h3>Component loadings</h3>
          <div className="pc-tabs">
            {ev.map((_, i) => (
              <button
                key={i}
                className={`pc-tab ${activePC === i ? "active" : ""}`}
                onClick={() => setActivePC(i)}
              >
                PC{i + 1}
              </button>
            ))}
          </div>
        </div>
        <p className="pc-desc">{PC_LABELS[activePC]}</p>
        <LoadingsChart pcIndex={activePC} />
      </div>

      <div className="insight-box">
        <div className="insight-icon green">★</div>
        <div>
          <div className="insight-title">Why GM is almost entirely PC2</div>
          <div className="insight-body">
            GM's correlation with AAPL, AMZN, and MSFT is only 0.08–0.10, while the tech trio
            correlates at 0.57–0.68 among themselves. PCA reflects this: the first eigenvector
            captures the shared tech movement; the second captures GM's orthogonal variance.
            GM's loading on PC2 is <strong>0.99</strong> — essentially a pure GM factor.
          </div>
        </div>
      </div>
    </div>
  );
}
