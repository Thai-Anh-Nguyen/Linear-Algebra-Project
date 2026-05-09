import RollingPCAChart from "../components/RollingPCAChart";
import MetricCard from "../components/MetricCard";
import { ROLLING_PCA } from "../data/stockData";

const pc1vals = ROLLING_PCA.map((d) => d.pc1);
const minPC1 = Math.min(...pc1vals);
const maxPC1 = Math.max(...pc1vals);
const rangePC1 = maxPC1 - minPC1;

export default function RollingPCA() {
  return (
    <div>
      <div className="metrics-row">
        <MetricCard label="PC1 range" value={`${(minPC1 * 100).toFixed(1)}–${(maxPC1 * 100).toFixed(1)}%`} sub="60-day rolling window" />
        <MetricCard label="PC1 variance shift" value={`${(rangePC1 * 100).toFixed(1)}pp`} sub="Max – min over period" color={rangePC1 > 0.08 ? "amber" : "green"} />
        <MetricCard label="Window size" value="60 days" sub="193 windows, 2021-04-01 → 2022-01-04" />
        <MetricCard label="Non-stationarity" value="Confirmed" sub="PC1 drops as 2022 approaches" color="amber" />
      </div>

      <div className="chart-card" style={{ marginBottom: "1.5rem" }}>
        <h3>Rolling 60-day explained variance · PC1 / PC2 / PC3</h3>
        <RollingPCAChart />
      </div>

      <div className="insight-grid">
        <div className="insight-box">
          <div className="insight-icon amber">!</div>
          <div>
            <div className="insight-title">PC1 is not stationary</div>
            <div className="insight-body">
              PC1 (market factor) explains ~61% of variance in early windows (Apr 2021)
              but falls to ~53% by Jan 2022. This shift signals that stock co-movements
              weakened in the second half of the year — stocks became more idiosyncratic.
            </div>
          </div>
        </div>

        <div className="insight-box">
          <div className="insight-icon green">★</div>
          <div>
            <div className="insight-title">PC2 stays relatively stable</div>
            <div className="insight-body">
              PC2 (GM factor) remains near 24–25% throughout. GM's low correlation with
              tech stocks is a persistent structural feature, not a regime artifact.
              This makes GM a consistent diversifier in this portfolio.
            </div>
          </div>
        </div>

        <div className="insight-box">
          <div className="insight-icon amber">↗</div>
          <div>
            <div className="insight-title">PC3 rises toward year-end</div>
            <div className="insight-body">
              PC3 variance grows from ~8% to ~13% by late 2021. This reflects
              increasing divergence between AMZN (which lagged +5% annualized) and
              the AAPL/MSFT pair (both up ~33–42%). The AMZN-vs-tech factor
              becomes more important as AMZN's growth concerns intensify.
            </div>
          </div>
        </div>

        <div className="insight-box">
          <div className="insight-icon green">⚠</div>
          <div>
            <div className="insight-title">Practical implication</div>
            <div className="insight-body">
              Because components drift over time, a PCA-based risk model must be
              re-estimated regularly (e.g., every 60 days). Using static loadings
              computed from the full-year data will overstate the market factor's
              explanatory power in later periods.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
