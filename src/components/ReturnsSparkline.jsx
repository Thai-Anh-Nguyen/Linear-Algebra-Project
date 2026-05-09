import { LineChart, Line, ResponsiveContainer, Tooltip } from "recharts";
import { DAILY_RETURNS, STOCK_COLORS } from "../data/stockData";

// Cumulative log-return series for a given ticker
function cumulative(ticker) {
  let cum = 0;
  return DAILY_RETURNS[ticker].map((d) => {
    cum += d.r;
    return { date: d.date, v: cum };
  });
}

export default function ReturnsSparkline({ ticker }) {
  const data = cumulative(ticker);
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
