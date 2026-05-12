import { useMemo, useState } from "react";
import { useData } from "../context/DataContext";
import MetricCard from "../components/MetricCard";
import {
  diversificationScore,
  diversificationLabel,
  riskAlert,
  pcaInsightBullets,
  recommendations,
  equalWeights,
  defensiveWeights,
  riskParityWeights,
  minVarianceWeights,
  normalizeWeights,
  portfolioReturn,
  portfolioVolatility,
  portfolioMarketBeta,
  crashImpact,
} from "../utils/portfolioMetrics";

const PRESET_INFO = {
  equal:    { label: "Equal",       hint: "1/N — neutral baseline." },
  defensive:{ label: "Defensive",   hint: "↓ exposure to PC1 (the dominant market factor)." },
  parity:   { label: "Risk parity", hint: "Inverse-volatility — each stock contributes equally to risk." },
  minvar:   { label: "Min-variance",hint: "Lowest-σ long-only portfolio (uses the full covariance matrix)." },
};

const fmtPct = (v, digits = 1) => `${(v * 100).toFixed(digits)}%`;
const fmtMoney = (v) => {
  const sign = v < 0 ? "-" : "";
  return `${sign}$${Math.abs(v).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
};

export default function Portfolio() {
  const { data } = useData();
  const { STOCKS, PCA_RESULTS, CORRELATION_MATRIX, ANNUALIZED_STATS, STOCK_COLORS } = data;
  const [activePreset, setActivePreset] = useState("equal");
  const ev = useMemo(() => PCA_RESULTS?.explainedVariance ?? [], [PCA_RESULTS]);
  const loadings = useMemo(() => PCA_RESULTS?.loadings ?? {}, [PCA_RESULTS]);

  // ── Top KPI metrics (PCA-derived, weight-independent) ──
  const divScore = diversificationScore(ev);
  const divLabel = diversificationLabel(divScore);
  const varExplained = ((ev[0] ?? 0) + (ev[1] ?? 0)) * 100;
  const alert = riskAlert(ev[0] ?? 0);
  const bullets = pcaInsightBullets(ev);
  const recs = recommendations(data);

  // ── Allocation state ──
  // Canonical "reset state when prop changes" pattern: track STOCKS identity
  // and reset weights during render when the ticker list changes.
  const [weights, setWeights] = useState(() => equalWeights(STOCKS.length));
  const [weightsKey, setWeightsKey] = useState(STOCKS);
  if (weightsKey !== STOCKS) {
    setWeightsKey(STOCKS);
    setWeights(equalWeights(STOCKS.length));
    setActivePreset("equal");
  }

  const handleWeightChange = (idx, pctValue) => {
    const newVal = Number.isFinite(pctValue) ? pctValue / 100 : 0;
    setWeights(prev => normalizeWeights(prev, idx, newVal));
    setActivePreset(null);
  };
  const applyPreset = (id) => {
    let w;
    if (id === "equal")     w = equalWeights(STOCKS.length);
    else if (id === "defensive") w = defensiveWeights(STOCKS, loadings);
    else if (id === "parity")    w = riskParityWeights(STOCKS, ANNUALIZED_STATS);
    else if (id === "minvar")    w = minVarianceWeights(STOCKS, CORRELATION_MATRIX, ANNUALIZED_STATS);
    if (w) {
      setWeights(w);
      setActivePreset(id);
    }
  };

  const portReturn = portfolioReturn(weights, STOCKS, ANNUALIZED_STATS);
  const portVol    = portfolioVolatility(weights, STOCKS, CORRELATION_MATRIX, ANNUALIZED_STATS);
  const portBeta   = portfolioMarketBeta(weights, STOCKS, loadings);

  // ── What-if state ──
  const [portfolioValue, setPortfolioValue] = useState(10000);
  const [shockPct, setShockPct] = useState(-10);
  const crash = useMemo(
    () => crashImpact(weights, STOCKS, loadings, shockPct, portfolioValue),
    [weights, STOCKS, loadings, shockPct, portfolioValue]
  );
  const sortedPerStock = useMemo(
    () => [...crash.perStock].sort((a, b) => Math.abs(b.dollar) - Math.abs(a.dollar)),
    [crash]
  );

  return (
    <div>
      <div className="metrics-row-3">
        <MetricCard
          label="Diversification Score"
          value={`${divScore}/100`}
          sub={divLabel}
          color={divScore < 40 ? "red" : divScore < 70 ? "amber" : "green"}
        />
        <MetricCard label="Variance Explained" value={`${varExplained.toFixed(0)}%`} sub="PC1 + PC2" />
        <div className={`risk-pill ${alert.level}`}>
          <div className="risk-pill-label">⚠ Risk Alert</div>
          <div className="risk-pill-text">{alert.text}</div>
        </div>
      </div>

      <div className="chart-card" style={{ marginBottom: "1.5rem" }}>
        <h3>PCA Insight</h3>
        <ul className="portfolio-bullets">
          {bullets.map((b, i) => <li key={i}>{b}</li>)}
        </ul>
      </div>

      <div className="chart-card" style={{ marginBottom: "1.5rem" }}>
        <div className="loadings-header">
          <h3>Allocation Editor</h3>
          <div className="alloc-presets">
            {Object.entries(PRESET_INFO).map(([id, { label }]) => (
              <button
                key={id}
                className={`pc-tab ${activePreset === id ? "active" : ""}`}
                onClick={() => applyPreset(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {activePreset && (
          <p className="alloc-preset-hint">{PRESET_INFO[activePreset].hint}</p>
        )}

        <div className="alloc-table">
          {STOCKS.map((s, i) => (
            <div className="alloc-row" key={s}>
              <span className="alloc-swatch" style={{ background: STOCK_COLORS?.[s] ?? "#2563eb" }} />
              <span className="alloc-ticker">{s}</span>
              <input
                type="range"
                className="alloc-slider"
                min={0}
                max={100}
                step={1}
                value={(weights[i] ?? 0) * 100}
                onChange={(e) => handleWeightChange(i, parseFloat(e.target.value))}
                style={{ accentColor: STOCK_COLORS?.[s] ?? "#2563eb" }}
              />
              <input
                type="number"
                className="alloc-input"
                min={0}
                max={100}
                step={0.1}
                value={((weights[i] ?? 0) * 100).toFixed(1)}
                onChange={(e) => handleWeightChange(i, parseFloat(e.target.value))}
              />
              <span className="alloc-unit">%</span>
            </div>
          ))}
        </div>

        <div className="alloc-summary">
          <div className="alloc-stat">
            <div className="alloc-stat-label">Expected return (annual)</div>
            <div className={`alloc-stat-value ${portReturn >= 0 ? "green" : "red"}`}>{fmtPct(portReturn)}</div>
          </div>
          <div className="alloc-stat">
            <div className="alloc-stat-label">Volatility (annual)</div>
            <div className="alloc-stat-value">{fmtPct(portVol)}</div>
          </div>
          <div className="alloc-stat">
            <div className="alloc-stat-label">Market beta (PC1)</div>
            <div className="alloc-stat-value">{portBeta.toFixed(2)}×</div>
          </div>
        </div>
        <p className="whatif-note">
          β ≈ 1 means the portfolio moves with the market 1:1. β &gt; 1 ⇒ more volatile than the market; β &lt; 1 ⇒ more defensive.
        </p>
      </div>

      <div className="chart-card" style={{ marginBottom: "1.5rem" }}>
        <h3>What-if · Market Crash</h3>

        <div className="whatif-grid">
          <label className="whatif-field">
            <span>Portfolio value</span>
            <div className="whatif-money">
              <span className="whatif-prefix">$</span>
              <input
                type="number"
                className="whatif-input wide"
                min={0}
                step={1000}
                value={portfolioValue}
                onChange={(e) => setPortfolioValue(Math.max(0, parseFloat(e.target.value) || 0))}
              />
            </div>
          </label>
          <label className="whatif-field">
            <span>Market drops</span>
            <div className="whatif-money">
              <input
                type="number"
                className="whatif-input"
                step={1}
                value={shockPct}
                onChange={(e) => setShockPct(parseFloat(e.target.value) || 0)}
              />
              <span className="whatif-prefix">%</span>
            </div>
          </label>
        </div>

        <div className={`whatif-result-box ${crash.totalDollar < 0 ? "loss" : "gain"}`}>
          <div className="whatif-result-label">Estimated portfolio impact</div>
          <div className="whatif-result-money">{fmtMoney(crash.totalDollar)}</div>
          <div className="whatif-result-pct">
            ({crash.totalPct >= 0 ? "+" : ""}{crash.totalPct.toFixed(2)}% of your portfolio)
          </div>
        </div>

        {sortedPerStock.length > 0 && (
          <>
            <div className="breakdown-title">Biggest contributors</div>
            <div className="breakdown-list">
              {sortedPerStock.map(x => (
                <div className="breakdown-row" key={x.stock}>
                  <span className="breakdown-swatch" style={{ background: STOCK_COLORS?.[x.stock] ?? "#2563eb" }} />
                  <span className="breakdown-ticker">{x.stock}</span>
                  <span className="breakdown-weight">{(x.weight * 100).toFixed(0)}%</span>
                  <div className="breakdown-bar">
                    <div
                      className={`breakdown-bar-fill ${x.dollar < 0 ? "loss" : "gain"}`}
                      style={{ width: `${(x.contribution * 100).toFixed(1)}%` }}
                    />
                  </div>
                  <span className={`breakdown-dollar ${x.dollar < 0 ? "loss" : "gain"}`}>
                    {fmtMoney(x.dollar)}
                  </span>
                  <span className="breakdown-pct">{x.pct >= 0 ? "+" : ""}{x.pct.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </>
        )}

        <p className="whatif-note">
          Estimated by applying the shock to PC1 and projecting through each stock's loading: stock<sub>i</sub> ≈ shock × L<sub>i,PC1</sub> × √N.
        </p>
      </div>

      <div className="chart-card">
        <h3>Recommendations</h3>
        <ul className="portfolio-bullets">
          {recs.map((r, i) => <li key={i}>{r}</li>)}
        </ul>
      </div>
    </div>
  );
}
