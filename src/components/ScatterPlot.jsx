import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer,
} from "recharts";
import { PCA_SCORES } from "../data/stockData";

const CustomDot = (props) => {
  const { cx, cy } = props;
  return <circle cx={cx} cy={cy} r={3} fill="#1D9E75" fillOpacity={0.55} stroke="none" />;
};

export default function ScatterPlot() {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ScatterChart margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" />
        <XAxis
          dataKey="pc1"
          name="PC1"
          type="number"
          label={{ value: "PC1 (Market Factor)", position: "insideBottom", offset: -2, fontSize: 11, fill: "var(--color-text-secondary, #888)" }}
          tick={{ fontSize: 10, fill: "var(--color-text-secondary, #888)" }}
          domain={["auto", "auto"]}
        />
        <YAxis
          dataKey="pc2"
          name="PC2"
          type="number"
          label={{ value: "PC2 (GM Factor)", angle: -90, position: "insideLeft", offset: 10, fontSize: 11, fill: "var(--color-text-secondary, #888)" }}
          tick={{ fontSize: 10, fill: "var(--color-text-secondary, #888)" }}
          domain={["auto", "auto"]}
        />
        <Tooltip
          cursor={{ strokeDasharray: "3 3" }}
          content={({ payload }) => {
            if (!payload?.length) return null;
            const d = payload[0]?.payload;
            return (
              <div style={{
                background: "var(--color-background-secondary, #1e1e1e)",
                border: "1px solid var(--color-border-tertiary, #333)",
                borderRadius: 6, padding: "6px 10px", fontSize: 12,
              }}>
                <div style={{ color: "var(--color-text-secondary, #888)", marginBottom: 2 }}>{d?.date}</div>
                <div>PC1: <strong>{d?.pc1?.toFixed(3)}</strong></div>
                <div>PC2: <strong>{d?.pc2?.toFixed(3)}</strong></div>
              </div>
            );
          }}
        />
        <ReferenceLine x={0} stroke="rgba(128,128,128,0.3)" />
        <ReferenceLine y={0} stroke="rgba(128,128,128,0.3)" />
        <Scatter data={PCA_SCORES} shape={<CustomDot />} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}
