import CorrelationHeatmap from "../components/CorrelationHeatmap";
import MetricCard from "../components/MetricCard";
import { useData } from "../context/DataContext";
import { processStockData } from "../utils/dataProcessor";

export default function Overview() {
  const { data, updateData, isLoading, setIsLoading, error, setError } = useData();
  const { STOCKS, ANNUALIZED_STATS, STOCK_COLORS, PCA_SCORES } = data;

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const csvString = e.target.result;
        const processedData = await processStockData(csvString);
        updateData(processedData);
      } catch (err) {
        console.error("Error processing data:", err);
        setError("Failed to process dataset. Please ensure it follows the correct format (Date, Ticker1, Ticker2, ... with prices).");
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

  const periodLabel = PCA_SCORES.length > 0 
    ? `${PCA_SCORES[0].date} – ${PCA_SCORES[PCA_SCORES.length - 1].date} · ${PCA_SCORES.length} days`
    : "No data";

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
              Upload a CSV with adjusted close prices to analyze a custom portfolio.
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
      </div>

      <div className="metrics-row">
        <MetricCard label="Stocks selected" value={STOCKS.length} sub={`All available`} />
        <MetricCard label="Period" value="Custom" sub={periodLabel} />
      </div>

      <div className="chart-row">
        <div className="chart-card" style={{ gridColumn: "1 / -1" }}>
          <h3>Correlation matrix · Adj Close log-returns</h3>
          <CorrelationHeatmap stocks={[...STOCKS, "SPX"]} />
        </div>
      </div>
    </div>
  );
}
