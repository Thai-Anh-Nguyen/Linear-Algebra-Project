import MetricCard from "../components/MetricCard";
import { STOCKS, ANNUALIZED_STATS, STOCK_COLORS, PCA_RESULTS, CORRELATION_MATRIX } from "../data/stockData";

function pairCorr(selected) {
  const arr = [...selected];
  if (arr.length < 2) return 0;
  let sum = 0, count = 0;
  for (let i = 0; i < arr.length; i++)
    for (let j = i + 1; j < arr.length; j++) {
      sum += CORRELATION_MATRIX[arr[i]][arr[j]];
      count++;
    }
  return count ? sum / count : 0;
}

export default function RiskExposure({ selected }) {
  const selectedArr = STOCKS.filter((t) => selected.has(t));
  const n = selectedArr.length || 1;

  const avgCorr = pairCorr(selected);
  const pc1 = PCA_RESULTS.explainedVariance[0];
  const divers = (1 - pc1) * 100;

  // Equal-weight portfolio vol
  const portVol = Math.sqrt(
    selectedArr.reduce((s, t) => s + (ANNUALIZED_STATS[t].vol / n) ** 2, 0)
  );

  // Per-stock risk contribution (simplified: weight * vol / portVol)
  const contributions = selectedArr.map((t) => ({
    ticker: t,
    contrib: ((ANNUALIZED_STATS[t].vol / n) ** 2) / (portVol ** 2 || 1),
  }));

  return (
    <div>
      <div className="metrics-row">
        <MetricCard
          label="Portfolio volatility"
          value={`${(portVol * 100).toFixed(1)}%`}
          sub="Equal-weight, annualized"
          color={portVol < 0.25 ? "green" : portVol < 0.35 ? "amber" : "red"}
        />
        <MetricCard
          label="Avg pairwise correlation"
          value={avgCorr.toFixed(3)}
          sub="Lower = more diversified"
          color={avgCorr < 0.3 ? "green" : avgCorr < 0.55 ? "amber" : "red"}
        />
        <MetricCard
          label="Diversification score"
          value={`${divers.toFixed(1)}%`}
          sub="1 − PC1 variance (full 4-stock PCA)"
          color={divers > 50 ? "green" : divers > 30 ? "amber" : "red"}
        />
        <MetricCard
          label="Market exposure (PC1)"
          value={`${(pc1 * 100).toFixed(1)}%`}
          sub="Systematic risk"
          color={pc1 < 0.5 ? "green" : pc1 < 0.65 ? "amber" : "red"}
        />
      </div>

      <div className="chart-row">
        <div className="chart-card">
          <h3>Per-stock risk contribution (equal-weight)</h3>
          <div className="risk-bars">
            {contributions.map(({ ticker, contrib }) => (
              <div key={ticker} className="risk-row">
                <span className="risk-name" style={{ color: STOCK_COLORS[ticker] }}>{ticker}</span>
                <div className="risk-track">
                  <div
                    className="risk-fill"
                    style={{ width: `${contrib * 100}%`, background: STOCK_COLORS[ticker] }}
                  />
                </div>
                <span className="risk-pct">{(contrib * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-card">
          <h3>Per-PC variance decomposition (4-stock PCA)</h3>
          <div className="risk-bars">
            {PCA_RESULTS.explainedVariance.map((v, i) => {
              const colors = ["#1D9E75", "#378ADD", "#BA7517", "#888780"];
              const labels = ["PC1 Market", "PC2 GM-specific", "PC3 AMZN-tech", "PC4 Residual"];
              return (
                <div key={i} className="risk-row">
                  <span className="risk-name" style={{ color: colors[i], width: 90, fontSize: 11 }}>{labels[i]}</span>
                  <div className="risk-track">
                    <div className="risk-fill" style={{ width: `${v * 100}%`, background: colors[i] }} />
                  </div>
                  <span className="risk-pct">{(v * 100).toFixed(1)}%</span>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: "1.5rem" }}>
            <h3 style={{ fontSize: 13, color: "var(--color-text-secondary, #888)", marginBottom: "0.75rem" }}>INDIVIDUAL STOCK STATS</h3>
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Ticker</th>
                  <th>Ann. Return</th>
                  <th>Ann. Vol</th>
                  <th>Sharpe (0% RF)</th>
                </tr>
              </thead>
              <tbody>
                {STOCKS.map((t) => {
                  const { ret, vol } = ANNUALIZED_STATS[t];
                  const sharpe = ret / vol;
                  return (
                    <tr key={t}>
                      <td style={{ color: STOCK_COLORS[t], fontWeight: 600 }}>{t}</td>
                      <td style={{ color: ret >= 0 ? "#1D9E75" : "#A32D2D" }}>
                        {ret >= 0 ? "+" : ""}{(ret * 100).toFixed(1)}%
                      </td>
                      <td>{(vol * 100).toFixed(1)}%</td>
                      <td style={{ color: sharpe > 1 ? "#1D9E75" : sharpe > 0.5 ? "#BA7517" : "#A32D2D" }}>
                        {sharpe.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
