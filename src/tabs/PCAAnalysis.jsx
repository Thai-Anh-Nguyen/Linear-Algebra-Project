import { useState } from "react";
import VarianceBars from "../components/VarianceBars";
import LoadingsChart from "../components/LoadingsChart";
import CumulativeVarianceChart from "../components/CumulativeVarianceChart";
import MetricCard from "../components/MetricCard";
import { useData } from "../context/DataContext";

const PC_LABELS = [
  "PC1 — Market factor (Most assets moving together)",
  "PC2 — Secondary factor (Contrast or asset-specific)",
  "PC3 — Tertiary factor",
  "PC4 — Residual movement",
];

/**
 * Generates dynamic, data-driven insights from PCA results
 */
function generateInsights(data, activePC) {
  const { STOCKS, PCA_RESULTS } = data;
  if (!STOCKS || !PCA_RESULTS) return [];

  const loadings = PCA_RESULTS.loadings;
  const explainedVariance = PCA_RESULTS.explainedVariance;
  const insights = [];

  // Analyze loadings for current PC
  const loadingMap = STOCKS.map(stock => ({
    stock,
    loading: loadings[stock]?.[activePC] || 0,
    absLoading: Math.abs(loadings[stock]?.[activePC] || 0)
  })).sort((a, b) => b.absLoading - a.absLoading);

  const strongPositive = loadingMap.filter(x => x.loading > 0.35);
  const strongNegative = loadingMap.filter(x => x.loading < -0.35);

  // Insight 1: Factor composition pattern
  if (strongPositive.length > 0 || strongNegative.length > 0) {
    let msg = '';
    if (strongPositive.length > 0) {
      msg += `${strongPositive.map(x => x.stock).join(" & ")} strongly dominate PC${activePC + 1}`;
      if (strongNegative.length > 0) msg += ' while ';
    }
    if (strongNegative.length > 0) {
      msg += `${strongNegative.map(x => x.stock).join(" & ")} move in opposite direction`;
    }
    msg += '.';
    insights.push({
      title: `PC${activePC + 1} Composition`,
      body: msg,
      icon: 'green'
    });
  }

  // Insight 2: Market factor interpretation (PC1 only)
  if (activePC === 0) {
    if (explainedVariance[0] > 0.55) {
      insights.push({
        title: 'Dominant Market Factor',
        body: `PC1 captures ${(explainedVariance[0] * 100).toFixed(1)}% of variance, indicating strong systematic risk. Most assets co-move with the market.`,
        icon: 'green'
      });
    }

    // Diversification metric
    const cumVar = explainedVariance.slice(0, 2).reduce((a, v) => a + v, 0);
    if (cumVar > 0.8) {
      insights.push({
        title: 'Well-Diversified Portfolio',
        body: `First two components explain ${(cumVar * 100).toFixed(1)}% of variance. Portfolio has good balance between systematic and idiosyncratic risks.`,
        icon: 'green'
      });
    } else if (cumVar > 0.7) {
      insights.push({
        title: 'Moderate Diversification',
        body: `First two components explain ${(cumVar * 100).toFixed(1)}% of variance. Consider adding uncorrelated assets for better risk management.`,
        icon: 'green'
      });
    }
  }

  // Insight 3: Secondary factor insights (PC2)
  if (activePC === 1 && explainedVariance[1] > 0.15) {
    insights.push({
      title: 'Sector/Style Divergence',
      body: `PC2 explains ${(explainedVariance[1] * 100).toFixed(1)}% of variance, revealing contrasting behavior. This factor captures sector or style differences within the portfolio.`,
      icon: 'green'
    });
  }

  // Default insight if nothing generated
  if (insights.length === 0) {
    insights.push({
      title: `Understanding PC${activePC + 1}`,
      body: `This component explains ${(explainedVariance[activePC] * 100).toFixed(1)}% of portfolio variance. Examine the factor loadings chart to identify which stocks drive this component.`,
      icon: 'green'
    });
  }

  return insights;
}

export default function PCAAnalysis() {
  const [activePC, setActivePC] = useState(0);
  const { data } = useData();
  const { PCA_RESULTS } = data;
  const ev = PCA_RESULTS.explainedVariance;
  const insights = generateInsights(data, activePC);

  return (
    <div>
      <div className="metrics-row">
        <MetricCard label="PC1 Explained" value={`${(ev[0] * 100).toFixed(1)}%`} sub="Shared Market Movement" color="green" />
        <MetricCard label="PC2 Explained" value={`${(ev[1] * 100).toFixed(1)}%`} sub="Asset-Specific Volatility" color="green" />
      </div>

      <div className="chart-row">
        <div className="chart-card">
          <h3>Variance Explained</h3>
          <VarianceBars />
        </div>

        <div className="chart-card">
          <h3>Cumulative Variance Explained</h3>
          <CumulativeVarianceChart />
        </div>
      </div>

      <div className="chart-card" style={{ marginBottom: "1.5rem" }}>
        <div className="loadings-header">
          <h3>Factor Loadings</h3>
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
        <p className="pc-desc" style={{ fontSize: '13px', color: '#666', marginBottom: '1.5rem', fontStyle: 'italic' }}>
          {PC_LABELS[activePC] || `PC${activePC + 1} factor loading`}
        </p>
        <LoadingsChart pcIndex={activePC} />
      </div>

      <div className="insight-grid">
        {insights.map((insight, idx) => (
          <div key={idx} className="insight-box">
            <div className="insight-icon green">i</div>
            <div>
              <div className="insight-title">{insight.title}</div>
              <div className="insight-body">{insight.body}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
