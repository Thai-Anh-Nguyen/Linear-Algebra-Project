import StockPicker from "../components/StockPicker";
import CorrelationHeatmap from "../components/CorrelationHeatmap";
import ReturnsSparkline from "../components/ReturnsSparkline";
import MetricCard from "../components/MetricCard";
import { STOCKS, ANNUALIZED_STATS, STOCK_COLORS } from "../data/stockData";

export default function Overview({ selected, onToggle }) {
  const selectedArr = STOCKS.filter((t) => selected.has(t));

  // Equal-weight portfolio stats
  const n = selectedArr.length || 1;
  const portRet = selectedArr.reduce((s, t) => s + ANNUALIZED_STATS[t].ret, 0) / n;
  const portVol = Math.sqrt(selectedArr.reduce((s, t) => s + ANNUALIZED_STATS[t].vol ** 2, 0) / n ** 2);

  return (
    <div>
      <StockPicker selected={selected} onToggle={onToggle} />

      <div className="metrics-row">
        <MetricCard
          label="Portfolio (eq. weight)"
          value={`${(portRet * 100).toFixed(1)}%`}
          sub="Annualized return"
          color={portRet >= 0 ? "green" : "red"}
        />
        <MetricCard
          label="Portfolio volatility"
          value={`${(portVol * 100).toFixed(1)}%`}
          sub="Annualized vol (eq. weight)"
          color={portVol < 0.25 ? "green" : portVol < 0.35 ? "amber" : "red"}
        />
        <MetricCard label="Stocks selected" value={selectedArr.length} sub={`of ${STOCKS.length} available`} />
        <MetricCard label="Period" value="2021" sub="Jan 2021 – Jan 2022 · 253 days" />
      </div>

      <div className="chart-row">
        <div className="chart-card" style={{ gridColumn: "1 / -1" }}>
          <h3>Correlation matrix · Adj Close log-returns</h3>
          <CorrelationHeatmap stocks={[...selectedArr, "SPX"]} />
        </div>
      </div>

      <div className="chart-card" style={{ marginBottom: "1.5rem" }}>
        <h3>Cumulative return · Jan 2021 – Jan 2022</h3>
        <div className="sparkline-grid">
          {STOCKS.map((ticker) => (
            <div key={ticker} className="sparkline-item">
              <div className="sparkline-header">
                <span className="spark-ticker" style={{ color: STOCK_COLORS[ticker] }}>{ticker}</span>
                <span className="spark-ret" style={{ color: ANNUALIZED_STATS[ticker].ret >= 0 ? "#1D9E75" : "#A32D2D" }}>
                  {ANNUALIZED_STATS[ticker].ret >= 0 ? "+" : ""}{(ANNUALIZED_STATS[ticker].ret * 100).toFixed(1)}%
                </span>
                <span className="spark-vol">σ {(ANNUALIZED_STATS[ticker].vol * 100).toFixed(1)}%</span>
              </div>
              <ReturnsSparkline ticker={ticker} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
