import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { ROLLING_PCA } from "../data/stockData";

const PC_COLORS = { pc1: "#1D9E75", pc2: "#378ADD", pc3: "#BA7517" };

// thin out to every 3rd point so the chart renders fast
const data = ROLLING_PCA.filter((_, i) => i % 3 === 0);

export default function RollingPCAChart() {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 10, fill: "var(--color-text-secondary, #888)" }}
          tickFormatter={(d) => d.slice(5)}
          interval={15}
        />
        <YAxis
          tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
          domain={[0, 0.75]}
          tick={{ fontSize: 11, fill: "var(--color-text-secondary, #888)" }}
        />
        <Tooltip
          formatter={(v, name) => [`${(v * 100).toFixed(1)}%`, name.toUpperCase()]}
          labelFormatter={(l) => `Date: ${l}`}
          contentStyle={{
            background: "var(--color-background-secondary, #1e1e1e)",
            border: "1px solid var(--color-border-tertiary, #333)",
            borderRadius: 6, fontSize: 12,
          }}
        />
        <Legend
          formatter={(v) => v.toUpperCase()}
          wrapperStyle={{ fontSize: 12 }}
        />
        <Line type="monotone" dataKey="pc1" stroke={PC_COLORS.pc1} dot={false} strokeWidth={2} name="pc1" />
        <Line type="monotone" dataKey="pc2" stroke={PC_COLORS.pc2} dot={false} strokeWidth={2} name="pc2" />
        <Line type="monotone" dataKey="pc3" stroke={PC_COLORS.pc3} dot={false} strokeWidth={1.5} strokeDasharray="4 2" name="pc3" />
      </LineChart>
    </ResponsiveContainer>
  );
}
