import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer,
} from "recharts";
import { useData } from "../context/DataContext";

export default function LoadingsChart({ pcIndex = 0 }) {
  const { data: globalData } = useData();
  const { STOCKS, STOCK_COLORS, PCA_RESULTS } = globalData;

  const data = STOCKS.map((ticker) => ({
    stock: ticker,
    loading: PCA_RESULTS.loadings[ticker][pcIndex],
    color: STOCK_COLORS[ticker],
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="stock" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={{stroke: '#e2e8f0'}} />
        <YAxis
          domain={[-1.1, 1.1]}
          tickFormatter={(v) => v.toFixed(1)}
          tick={{ fontSize: 11, fill: "#64748b" }}
          axisLine={{stroke: '#e2e8f0'}}
        />
        <Tooltip
          formatter={(v) => [v.toFixed(4), "Loading"]}
          contentStyle={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
            fontSize: 12,
            padding: '8px 12px'
          }}
          labelStyle={{ color: "#1e293b", fontWeight: 700, marginBottom: '4px' }}
        />
        <ReferenceLine y={0} stroke="#94a3b8" />
        <Bar dataKey="loading" radius={[4, 4, 0, 0]} barSize={40}>
          {data.map((entry) => (
            <Cell key={entry.stock} fill={entry.color} fillOpacity={0.8} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
