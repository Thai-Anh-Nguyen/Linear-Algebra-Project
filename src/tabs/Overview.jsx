import { useMemo } from "react";
import CorrelationHeatmap from "../components/CorrelationHeatmap";
import MetricCard from "../components/MetricCard";
import { useData } from "../context/DataContext";
import { parseRawCsv } from "../utils/dataProcessor";

const PRESETS = [
  { id: "1M",  days: 21  },
  { id: "3M",  days: 63  },
  { id: "6M",  days: 126 },
  { id: "1Y",  days: 252 },
  { id: "All", days: null },
];

function subtractTradingDays(endDate, days) {
  // Trading-day approximation: 252 days/year ≈ 5/7 of calendar days.
  // Pad by ~1.5× so we comfortably cover weekends/holidays.
  const calendarDays = Math.ceil(days * 1.5);
  const d = new Date(endDate);
  d.setDate(d.getDate() - calendarDays);
  return d.toISOString().slice(0, 10);
}

export default function Overview() {
  const {
    data, rawData, period, setPeriod, benchmarkTicker,
    updateRawData, isLoading, setIsLoading, error, setError,
  } = useData();
  const { STOCKS, ALL_STOCKS, PCA_SCORES, PERIOD } = data;

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const parsed = await parseRawCsv(e.target.result);
        updateRawData(parsed);
      } catch (err) {
        console.error("Error processing data:", err);
        setError(err.message || "Failed to process dataset. Ensure the CSV has a date column and at least two price columns.");
      } finally {
        setIsLoading(false);
      }
    };
    reader.onerror = () => {
      setError("Failed to read file.");
      setIsLoading(false);
    };
    reader.readAsText(file);
  };

  const activePreset = useMemo(() => {
    if (!rawData) return "All";
    if (!period.start && !period.end) return "All";
    if (period.end !== rawData.dateMax) return null;
    for (const p of PRESETS) {
      if (p.days === null) continue;
      const expected = subtractTradingDays(rawData.dateMax, p.days);
      if (period.start === expected) return p.id;
    }
    return null;
  }, [rawData, period]);

  const handlePreset = (preset) => {
    if (!rawData) return;
    if (preset.days === null) {
      setPeriod({ start: null, end: null });
    } else {
      setPeriod({
        start: subtractTradingDays(rawData.dateMax, preset.days),
        end: rawData.dateMax,
      });
    }
  };

  const periodLabel = PCA_SCORES?.length > 0
    ? `${PCA_SCORES[0].date} – ${PCA_SCORES[PCA_SCORES.length - 1].date} · ${PCA_SCORES.length} days`
    : (PERIOD ? `${PERIOD.start} – ${PERIOD.end} · ${PERIOD.days} days` : "No data");

  return (
    <div>
      <div style={{
        padding: "1.5rem",
        backgroundColor: "#ffffff",
        borderRadius: "12px",
        border: "1px solid #e5e7eb",
        marginBottom: "1.5rem",
        boxShadow: "0 1px 3px rgba(0,0,0,0.1)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: "600", color: "#111827" }}>Dataset Management</h3>
            <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.875rem", color: "#6b7280" }}>
              Upload a CSV with a date column and adjusted close prices. Benchmark tickers (SPX, SPY, VNINDEX, etc.) are auto-detected and excluded from PCA.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <a
              href="/sample_stocks.csv"
              download
              style={{ fontSize: "0.875rem", color: "#6366f1", textDecoration: "none", fontWeight: "500" }}
            >
              Download Sample
            </a>
            <label className="ev-button" style={{ cursor: "pointer", display: "inline-block" }}>
              {isLoading ? "Processing..." : "Upload CSV"}
              <input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                style={{ display: "none" }}
                disabled={isLoading}
              />
            </label>
          </div>
        </div>
        {error && (
          <div style={{ marginTop: "1rem", padding: "0.75rem", backgroundColor: "#fef2f2", color: "#991b1b", borderRadius: "8px", fontSize: "0.875rem", border: "1px solid #fecaca" }}>
            {error}
          </div>
        )}
        {rawData && (
          <div className="period-row">
            <div className="period-label">Period</div>
            <div className="period-presets">
              {PRESETS.map(p => (
                <button
                  key={p.id}
                  className={`pc-tab ${activePreset === p.id ? "active" : ""}`}
                  onClick={() => handlePreset(p)}
                >
                  {p.id}
                </button>
              ))}
            </div>
            <div className="period-custom">
              <span>Custom:</span>
              <input
                type="date"
                value={period.start || rawData.dateMin}
                min={rawData.dateMin}
                max={rawData.dateMax}
                onChange={(e) => setPeriod({ start: e.target.value, end: period.end || rawData.dateMax })}
              />
              <span>→</span>
              <input
                type="date"
                value={period.end || rawData.dateMax}
                min={rawData.dateMin}
                max={rawData.dateMax}
                onChange={(e) => setPeriod({ start: period.start || rawData.dateMin, end: e.target.value })}
              />
            </div>
          </div>
        )}
      </div>

      <div className="metrics-row">
        <MetricCard label="Stocks selected" value={STOCKS.length} sub={benchmarkTicker ? `Benchmark: ${benchmarkTicker}` : "No benchmark"} />
        <MetricCard label="Period" value={PCA_SCORES?.length ? `${PCA_SCORES.length}d` : "—"} sub={periodLabel} />
      </div>

      <div className="chart-row">
        <div className="chart-card" style={{ gridColumn: "1 / -1" }}>
          <h3>Correlation matrix · Adj Close log-returns</h3>
          <CorrelationHeatmap stocks={ALL_STOCKS} />
        </div>
      </div>
    </div>
  );
}
