const fs = require('fs');

const tickers = ["AAPL", "AMZN", "GM", "MSFT", "SPX"];
const startDate = new Date("2023-01-01");
const rows = [["Date", ...tickers]];

let prices = [150, 100, 35, 250, 4000];

for (let i = 0; i < 100; i++) {
  const date = new Date(startDate);
  date.setDate(date.getDate() + i);
  const dateStr = date.toISOString().split('T')[0];
  
  prices = prices.map(p => p * (1 + (Math.random() - 0.48) * 0.02)); // Slight upward bias
  rows.push([dateStr, ...prices.map(p => p.toFixed(2))]);
}

const csv = rows.map(r => r.join(",")).join("\n");
fs.writeFileSync('sample_stocks.csv', csv);
console.log("Generated sample_stocks.csv");
