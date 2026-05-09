import { LineChart, Line, ResponsiveContainer, Tooltip } from "recharts";
import { useData } from "../context/DataContext";

export default function ReturnsSparkline({ ticker }) {
  const { data: globalData } = useData();
  const { DAILY_RETURNS, STOCK_COLORS } = globalData;

  // Cumulative log-return series for a given ticker
  const data = (() => {
    let cum = 0;
    return DAILY_RETURNS[ticker]?.map((d) => {
      cum += d.r;
      return { date: d.date, v: cum };
    }) || [];
  })();

  const last = data[data.length - 1]?.v ?? 0;
  const color = last >= 0 ? STOCK_COLORS[ticker] : "#A32D2D";

  return (
    <ResponsiveContainer width="100%" height={60}>
      <LineChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <Line type="monotone" dataKey="v" stroke={color} dot={false} strokeWidth={1.5} />
        <Tooltip
          formatter={(v) => [`${(v * 100).toFixed(1)}%`, "Cum. return"]}
          contentStyle={{ fontSize: 11, padding: "4px 8px" }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
