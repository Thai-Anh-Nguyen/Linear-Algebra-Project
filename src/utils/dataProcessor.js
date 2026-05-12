import { PCA } from "ml-pca";
import Papa from "papaparse";
import * as ss from "simple-statistics";

const DATE_COLUMN_CANDIDATES = ["date", "datetime", "timestamp", "time"];
const BENCHMARK_CANDIDATES = [
  "SPX", "SPY", "^GSPC", "^DJI", "^IXIC", "QQQ",
  "VNINDEX", "VN-INDEX", "VNI", "VN30",
];
const DEFAULT_COLORS = [
  "#1D9E75", "#378ADD", "#BA7517", "#7B68EE",
  "#E63946", "#9333EA", "#0EA5E9", "#F59E0B",
  "#10B981", "#EC4899",
];

function detectDateColumn(columns) {
  const match = columns.find(c => DATE_COLUMN_CANDIDATES.includes(c.toLowerCase()));
  return match || columns[0];
}

function detectBenchmark(tickers) {
  const upper = tickers.map(t => t.toUpperCase());
  for (const candidate of BENCHMARK_CANDIDATES) {
    const idx = upper.indexOf(candidate.toUpperCase());
    if (idx !== -1) return tickers[idx];
  }
  return null;
}

/**
 * Parse a CSV of (date, price, price, ...) into a normalized raw shape.
 * Auto-detects the date column and a likely benchmark ticker.
 * Heavy parse runs once; period filtering reuses this output.
 */
export function parseRawCsv(csvString) {
  return new Promise((resolve, reject) => {
    Papa.parse(csvString, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const rows = results.data;
          if (rows.length < 2) throw new Error("CSV needs at least 2 rows.");

          const columns = Object.keys(rows[0]);
          const dateColumn = detectDateColumn(columns);
          const tickers = columns.filter(c => c !== dateColumn);
          if (tickers.length < 2) throw new Error("CSV needs at least 2 ticker columns.");

          const detectedBenchmark = detectBenchmark(tickers);

          const normalized = rows
            .map(r => ({ date: String(r[dateColumn]), prices: r }))
            .filter(r => r.date && r.date !== "null");

          const dateMin = normalized[0].date;
          const dateMax = normalized[normalized.length - 1].date;

          resolve({
            rows: normalized,
            dateColumn,
            tickers,
            detectedBenchmark,
            dateMin,
            dateMax,
          });
        } catch (err) {
          reject(err);
        }
      },
      error: (err) => reject(err),
    });
  });
}

/**
 * Pure derivation: filter by period, compute log-returns, run PCA,
 * correlation matrix, annualized stats. Cheap to re-run on period change.
 */
export function derivePcaResults(rawData, { start, end, benchmarkTicker } = {}) {
  if (!rawData) return null;

  const { rows, tickers } = rawData;
  const effectiveBenchmark = benchmarkTicker === undefined
    ? rawData.detectedBenchmark
    : benchmarkTicker;

  const filtered = rows.filter(r => {
    if (start && r.date < start) return false;
    if (end && r.date > end) return false;
    return true;
  });
  if (filtered.length < 2) throw new Error("Selected period has fewer than 2 data points.");

  const pcaTickers = effectiveBenchmark
    ? tickers.filter(t => t !== effectiveBenchmark)
    : [...tickers];
  if (pcaTickers.length < 2) throw new Error("Need at least 2 non-benchmark tickers for PCA.");

  const allTickers = effectiveBenchmark ? [...pcaTickers, effectiveBenchmark] : [...pcaTickers];

  // Log-returns
  const dailyReturns = {};
  allTickers.forEach(t => {
    dailyReturns[t] = [];
    for (let i = 1; i < filtered.length; i++) {
      const p1 = filtered[i].prices[t];
      const p0 = filtered[i - 1].prices[t];
      if (p0 > 0 && p1 > 0) {
        dailyReturns[t].push({ date: filtered[i].date, r: Math.log(p1 / p0) });
      }
    }
  });

  // PCA matrix
  const numDays = dailyReturns[pcaTickers[0]].length;
  if (numDays < 2) throw new Error("Not enough return observations after filtering.");
  const pcaMatrix = [];
  for (let i = 0; i < numDays; i++) {
    pcaMatrix.push(pcaTickers.map(t => dailyReturns[t][i].r));
  }

  const pca = new PCA(pcaMatrix, { center: true, scale: true });
  const explainedVariance = pca.getExplainedVariance();
  const cumulativeVariance = explainedVariance.reduce((acc, v, i) => {
    acc.push((acc[i - 1] || 0) + v);
    return acc;
  }, []);

  const eigData = pca.getEigenvectors().data;
  const loadings = {};
  pcaTickers.forEach((t, i) => { loadings[t] = eigData[i].slice(0, 4); });

  const scores = pca.predict(pcaMatrix).data;
  const pcaScores = dailyReturns[pcaTickers[0]].map((d, i) => ({
    date: d.date,
    pc1: scores[i][0],
    pc2: scores[i][1],
    pc3: scores[i][2],
  }));

  // Correlation matrix
  const correlationMatrix = {};
  allTickers.forEach(t1 => {
    correlationMatrix[t1] = {};
    allTickers.forEach(t2 => {
      const r1 = dailyReturns[t1].map(d => d.r);
      const r2 = dailyReturns[t2].map(d => d.r);
      correlationMatrix[t1][t2] = ss.sampleCorrelation(r1, r2);
    });
  });

  // Annualized stats
  const annualizedStats = {};
  allTickers.forEach(t => {
    const returns = dailyReturns[t].map(d => d.r);
    annualizedStats[t] = {
      ret: ss.mean(returns) * 252,
      vol: ss.standardDeviation(returns) * Math.sqrt(252),
    };
  });

  // Colors
  const stockColors = {};
  allTickers.forEach((t, i) => { stockColors[t] = DEFAULT_COLORS[i % DEFAULT_COLORS.length]; });
  if (effectiveBenchmark) stockColors[effectiveBenchmark] = "#888780";

  const stockSectors = {};
  allTickers.forEach(t => { stockSectors[t] = t === effectiveBenchmark ? "Index" : "Other"; });

  return {
    STOCKS: pcaTickers,
    ALL_STOCKS: allTickers,
    BENCHMARK: effectiveBenchmark,
    STOCK_COLORS: stockColors,
    STOCK_SECTORS: stockSectors,
    CORRELATION_MATRIX: correlationMatrix,
    PCA_RESULTS: {
      explainedVariance: explainedVariance.slice(0, 4),
      cumulativeVariance: cumulativeVariance.slice(0, 4),
      loadings,
    },
    ANNUALIZED_STATS: annualizedStats,
    PCA_SCORES: pcaScores,
    DAILY_RETURNS: dailyReturns,
    ROLLING_PCA: [],
    PERIOD: {
      start: filtered[0].date,
      end: filtered[filtered.length - 1].date,
      days: filtered.length,
    },
  };
}

/**
 * Convenience: parse + derive in one shot (used by initial upload).
 */
export async function processStockData(csvString, benchmarkTicker) {
  const raw = await parseRawCsv(csvString);
  return {
    raw,
    derived: derivePcaResults(raw, { benchmarkTicker }),
  };
}
