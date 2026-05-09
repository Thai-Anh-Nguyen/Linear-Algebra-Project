import { PCA_RESULTS } from "../data/stockData";

const PC_COLORS = ["#1D9E75", "#378ADD", "#BA7517", "#888780"];
const PC_LABELS = ["PC1 — Market factor", "PC2 — GM factor", "PC3 — AMZN vs tech", "PC4 — Residual"];

export default function VarianceBars() {
  const { explainedVariance, cumulativeVariance } = PCA_RESULTS;

  return (
    <div className="variance-bars">
      {explainedVariance.map((v, i) => (
        <div key={i} className="vbar-row">
          <div className="vbar-label" style={{ color: PC_COLORS[i] }}>PC{i + 1}</div>
          <div className="vbar-track">
            <div
              className="vbar-fill"
              style={{ width: `${v * 100}%`, background: PC_COLORS[i] }}
            />
          </div>
          <div className="vbar-pct">{(v * 100).toFixed(1)}%</div>
          <div className="vbar-cum">cum {(cumulativeVariance[i] * 100).toFixed(1)}%</div>
          <div className="vbar-desc">{PC_LABELS[i]}</div>
        </div>
      ))}
    </div>
  );
}
