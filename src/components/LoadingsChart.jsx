import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer,
} from "recharts";
import { STOCKS, STOCK_COLORS, PCA_RESULTS } from "../data/stockData";

export default function LoadingsChart({ pcIndex = 0 }) {
  const data = STOCKS.map((ticker) => ({
    stock: ticker,
    loading: PCA_RESULTS.loadings[ticker][pcIndex],
    color: STOCK_COLORS[ticker],
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" />
        <XAxis dataKey="stock" tick={{ fontSize: 12, fill: "var(--color-text-secondary, #888)" }} />
        <YAxis
          domain={[-1.1, 1.1]}
          tickFormatter={(v) => v.toFixed(1)}
          tick={{ fontSize: 11, fill: "var(--color-text-secondary, #888)" }}
        />
        <Tooltip
          formatter={(v) => [v.toFixed(4), "Loading"]}
          contentStyle={{
            background: "var(--color-background-secondary, #1e1e1e)",
            border: "1px solid var(--color-border-tertiary, #333)",
            borderRadius: 6,
            fontSize: 12,
          }}
          labelStyle={{ color: "var(--color-text-primary, #eee)", fontWeight: 600 }}
        />
        <ReferenceLine y={0} stroke="rgba(128,128,128,0.3)" />
        <Bar dataKey="loading" radius={[3, 3, 0, 0]}>
          {data.map((entry) => (
            <Cell key={entry.stock} fill={entry.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
