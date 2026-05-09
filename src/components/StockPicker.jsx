import { STOCKS, STOCK_COLORS, STOCK_SECTORS } from "../data/stockData";

export default function StockPicker({ selected, onToggle }) {
  return (
    <div className="stock-picker">
      {STOCKS.map((ticker) => (
        <button
          key={ticker}
          className={`stock-chip ${selected.has(ticker) ? "selected" : ""}`}
          style={selected.has(ticker) ? { background: STOCK_COLORS[ticker], borderColor: STOCK_COLORS[ticker] } : {}}
          onClick={() => onToggle(ticker)}
          title={STOCK_SECTORS[ticker]}
        >
          {ticker}
          <span className="chip-sector">{STOCK_SECTORS[ticker]}</span>
        </button>
      ))}
    </div>
  );
}
