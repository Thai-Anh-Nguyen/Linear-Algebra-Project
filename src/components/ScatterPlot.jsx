import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer,
} from "recharts";
import { useData } from "../context/DataContext";

const CustomDot = (props) => {
  const { cx, cy } = props;
  return <circle cx={cx} cy={cy} r={4} fill="#6366f1" fillOpacity={0.8} stroke="#fff" strokeWidth={1} />;
};

export default function ScatterPlot() {
  const { data } = useData();
  const { PCA_SCORES } = data;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <ScatterChart margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis
          dataKey="pc1"
          name="PC1"
          type="number"
          label={{ value: "PC1", position: "insideBottom", offset: -2, fontSize: 11, fill: "#64748b" }}
          tick={{ fontSize: 10, fill: "#64748b" }}
          domain={["auto", "auto"]}
        />
        <YAxis
          dataKey="pc2"
          name="PC2"
          type="number"
          label={{ value: "PC2", angle: -90, position: "insideLeft", offset: 10, fontSize: 11, fill: "#64748b" }}
          tick={{ fontSize: 10, fill: "#64748b" }}
          domain={["auto", "auto"]}
        />
        <Tooltip
          cursor={{ strokeDasharray: "3 3" }}
          content={({ payload }) => {
            if (!payload?.length) return null;
            const d = payload[0]?.payload;
            return (
              <div style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                borderRadius: 8, padding: "8px 12px", fontSize: 12,
              }}>
                <div style={{ color: "#1e293b", fontWeight: 600, marginBottom: '4px' }}>{d?.date}</div>
                <div style={{ color: "#1e293b" }}>PC1: <strong style={{ color: "#2563eb" }}>{d?.pc1?.toFixed(3)}</strong></div>
                <div style={{ color: "#1e293b" }}>PC2: <strong style={{ color: "#2563eb" }}>{d?.pc2?.toFixed(3)}</strong></div>
              </div>
            );
          }}
        />
        <ReferenceLine x={0} stroke="#94a3b8" strokeDasharray="5 5" />
        <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="5 5" />
        <Scatter data={PCA_SCORES} shape={<CustomDot />} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}
