import { PCA } from "ml-pca";
import Papa from "papaparse";
import * as ss from "simple-statistics";

/**
 * Processes raw CSV data (Date, Ticker1, Ticker2, ...) into the application's data format.
 * Assumes the CSV contains adjusted close prices.
 */
export async function processStockData(csvString, benchmarkTicker = "SPX") {
  return new Promise((resolve, reject) => {
    Papa.parse(csvString, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const data = results.data;
          if (data.length < 2) throw new Error("Insufficient data (at least 2 rows required)");

          const columns = Object.keys(data[0]);
          const tickers = columns.filter(col => col !== "Date");
          const pcaTickers = tickers.filter(t => t !== benchmarkTicker);

          // 1. Compute Log-Returns
          const dailyReturns = {};
          tickers.forEach(ticker => {
            dailyReturns[ticker] = [];
            for (let i = 1; i < data.length; i++) {
              const p1 = data[i][ticker];
              const p0 = data[i - 1][ticker];
              if (p0 > 0 && p1 > 0) {
                dailyReturns[ticker].push({
                  date: data[i].Date,
                  r: Math.log(p1 / p0)
                });
              }
            }
          });

          // 2. Align Data (ensure all tickers have same dates)
          // For simplicity, we assume the CSV is already well-formed and aligned.

          // 3. Prepare matrix for PCA (Standardized Returns)
          const pcaMatrix = [];
          const numDays = dailyReturns[pcaTickers[0]].length;
          
          for (let i = 0; i < numDays; i++) {
            const row = pcaTickers.map(ticker => dailyReturns[ticker][i].r);
            pcaMatrix.push(row);
          }

          // 4. Perform PCA
          const pca = new PCA(pcaMatrix, { center: true, scale: true });
          const explainedVariance = pca.getExplainedVariance();
          const cumulativeVariance = explainedVariance.reduce((acc, val, i) => {
            acc.push((acc[i - 1] || 0) + val);
            return acc;
          }, []);

          const loadingsData = pca.getEigenvectors().data; // rows are variables, columns are components
          const loadings = {};
          pcaTickers.forEach((ticker, i) => {
            loadings[ticker] = loadingsData[i].slice(0, 4); // Top 4 PCs
          });

          const scoresData = pca.predict(pcaMatrix).data;
          const pcaScores = dailyReturns[pcaTickers[0]].map((d, i) => ({
            date: d.date,
            pc1: scoresData[i][0],
            pc2: scoresData[i][1],
            pc3: scoresData[i][2]
          }));

          // 5. Correlation Matrix
          const correlationMatrix = {};
          const allTickersForCorr = [...pcaTickers];
          if (tickers.includes(benchmarkTicker)) allTickersForCorr.push(benchmarkTicker);

          allTickersForCorr.forEach(t1 => {
            correlationMatrix[t1] = {};
            allTickersForCorr.forEach(t2 => {
              const r1 = dailyReturns[t1].map(d => d.r);
              const r2 = dailyReturns[t2].map(d => d.r);
              correlationMatrix[t1][t2] = ss.sampleCorrelation(r1, r2);
            });
          });

          // 6. Annualized Stats
          const annualizedStats = {};
          tickers.forEach(ticker => {
            const returns = dailyReturns[ticker].map(d => d.r);
            const avgRet = ss.mean(returns);
            const vol = ss.standardDeviation(returns);
            annualizedStats[ticker] = {
              ret: avgRet * 252, // Annualized
              vol: vol * Math.sqrt(252)
            };
          });

          // 7. Colors and Sectors (Defaults)
          const colors = ["#1D9E75", "#378ADD", "#BA7517", "#7B68EE", "#888780", "#E63946", "#F1FAEE", "#A8DADC"];
          const stockColors = {};
          tickers.forEach((ticker, i) => {
            stockColors[ticker] = colors[i % colors.length];
          });
          if (tickers.includes(benchmarkTicker)) stockColors[benchmarkTicker] = "#888780";

          const stockSectors = {};
          tickers.forEach(ticker => {
            stockSectors[ticker] = ticker === benchmarkTicker ? "Index" : "Other";
          });

          resolve({
            STOCKS: pcaTickers,
            ALL_STOCKS: allTickersForCorr,
            STOCK_COLORS: stockColors,
            STOCK_SECTORS: stockSectors,
            CORRELATION_MATRIX: correlationMatrix,
            PCA_RESULTS: {
              explainedVariance: explainedVariance.slice(0, 4),
              cumulativeVariance: cumulativeVariance.slice(0, 4),
              loadings
            },
            ANNUALIZED_STATS: annualizedStats,
            PCA_SCORES: pcaScores,
            DAILY_RETURNS: dailyReturns,
            ROLLING_PCA: [] // Skipping rolling PCA for now as it's computationally intensive
          });
        } catch (err) {
          reject(err);
        }
      },
      error: (err) => reject(err)
    });
  });
}
