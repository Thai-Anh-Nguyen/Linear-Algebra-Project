import { useData } from "../context/DataContext";

function corrColor(v) {
  // red → white → green, mapped from -1..1
  if (v >= 0) {
    const t = v;
    const r = Math.round(255 * (1 - t * 0.5));
    const g = Math.round(255 * (0.6 + t * 0.3));
    const b = Math.round(255 * (1 - t * 0.5));
    return `rgb(${r},${g},${b})`;
  } else {
    const t = -v;
    const r = Math.round(255 * (0.6 + t * 0.4));
    const g = Math.round(255 * (1 - t * 0.5));
    const b = Math.round(255 * (1 - t * 0.5));
    return `rgb(${r},${g},${b})`;
  }
}

export default function CorrelationHeatmap({ stocks }) {
  const { data } = useData();
  const { ALL_STOCKS, CORRELATION_MATRIX } = data;
  const tickers = stocks && stocks.length > 0 ? stocks : ALL_STOCKS;

  return (
    <div className="heatmap-wrap">
      <div
        className="heatmap-grid"
        style={{ gridTemplateColumns: `64px repeat(${tickers.length}, 1fr)` }}
      >
        {/* header row */}
        <div className="heatmap-cell header" />
        {tickers.map((t) => (
          <div key={t} className="heatmap-cell header col-header">{t}</div>
        ))}

        {/* data rows */}
        {tickers.map((row) => (
          <div key={`row-${row}`} style={{ display: 'contents' }}>
            <div className="heatmap-cell header row-header">{row}</div>
            {tickers.map((col) => {
              const v = CORRELATION_MATRIX[row]?.[col] ?? 0;
              return (
                <div
                  key={`${row}-${col}`}
                  className="heatmap-cell data"
                  style={{ background: corrColor(v), color: Math.abs(v) > 0.4 ? "#1a1a1a" : "#333" }}
                  title={`${row} vs ${col}: ${v.toFixed(4)}`}
                >
                  {v.toFixed(2)}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* legend */}
      <div className="heatmap-legend">
        <span style={{ color: "rgb(230,100,100)" }}>−1.0</span>
        <div className="legend-gradient" />
        <span style={{ color: "rgb(80,200,120)" }}>+1.0</span>
      </div>
    </div>
  );
}
