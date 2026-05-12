import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer, LabelList,
} from "recharts";
import { useData } from "../context/DataContext";

const PC_COLOR = "#378ADD";
const CUM_COLOR = "#1D9E75";

export default function CumulativeVarianceChart() {
  const { data } = useData();
  const { explainedVariance, cumulativeVariance } = data.PCA_RESULTS;

  const chartData = explainedVariance.map((v, i) => ({
    pc: `PC${i + 1}`,
    individual: v * 100,
    cumulative: cumulativeVariance[i] * 100,
  }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={chartData} margin={{ top: 16, right: 24, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey="pc"
          tick={{ fontSize: 12, fill: "#64748b" }}
          axisLine={{ stroke: "#e2e8f0" }}
        />
        <YAxis
          domain={[0, 100]}
          tickFormatter={(v) => `${v}%`}
          tick={{ fontSize: 11, fill: "#64748b" }}
          axisLine={{ stroke: "#e2e8f0" }}
        />
        <Tooltip
          formatter={(v, name) => [`${v.toFixed(1)}%`, name === "individual" ? "Variance" : "Cumulative"]}
          contentStyle={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
            fontSize: 12,
            padding: "8px 12px",
          }}
          labelStyle={{ color: "#1e293b", fontWeight: 700, marginBottom: "4px" }}
        />
        <ReferenceLine y={80} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: "80%", position: "right", fontSize: 10, fill: "#94a3b8" }} />
        <Bar dataKey="individual" fill={PC_COLOR} fillOpacity={0.75} radius={[4, 4, 0, 0]} barSize={42} />
        <Line
          type="monotone"
          dataKey="cumulative"
          stroke={CUM_COLOR}
          strokeWidth={2.5}
          dot={{ r: 4, fill: CUM_COLOR, stroke: "#fff", strokeWidth: 1.5 }}
          activeDot={{ r: 5 }}
        >
          <LabelList
            dataKey="cumulative"
            position="top"
            formatter={(v) => `${v.toFixed(0)}%`}
            style={{ fontSize: 10, fill: CUM_COLOR, fontWeight: 600 }}
          />
        </Line>
      </ComposedChart>
    </ResponsiveContainer>
  );
}
