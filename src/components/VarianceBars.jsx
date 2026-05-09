import { useData } from "../context/DataContext";

const PC_COLORS = ["#1D9E75", "#378ADD", "#BA7517", "#7B68EE", "#888780", "#E63946"];

export default function VarianceBars() {
  const { data } = useData();
  const { explainedVariance, cumulativeVariance } = data.PCA_RESULTS;

  return (
    <div className="variance-bars">
      {explainedVariance.map((v, i) => (
        <div key={i} className="vbar-row">
          <div className="vbar-label" style={{ color: PC_COLORS[i % PC_COLORS.length] }}>PC{i + 1}</div>
          <div className="vbar-track">
            <div
              className="vbar-fill"
              style={{ width: `${v * 100}%`, background: PC_COLORS[i % PC_COLORS.length] }}
            />
          </div>
          <div className="vbar-pct">{(v * 100).toFixed(1)}%</div>
          <div className="vbar-cum">cum {(cumulativeVariance[i] * 100).toFixed(1)}%</div>
        </div>
      ))}
    </div>
  );
}
