import { createContext, useContext, useMemo, useState } from "react";
import * as initialData from "../data/stockData";
import { derivePcaResults } from "../utils/dataProcessor";

const DataContext = createContext();

const SEEDED_DATA = {
  STOCKS: initialData.STOCKS,
  ALL_STOCKS: initialData.ALL_STOCKS,
  BENCHMARK: initialData.ALL_STOCKS?.find(t => !initialData.STOCKS.includes(t)) ?? null,
  STOCK_COLORS: initialData.STOCK_COLORS,
  STOCK_SECTORS: initialData.STOCK_SECTORS,
  CORRELATION_MATRIX: initialData.CORRELATION_MATRIX,
  PCA_RESULTS: initialData.PCA_RESULTS,
  ANNUALIZED_STATS: initialData.ANNUALIZED_STATS,
  PCA_SCORES: initialData.PCA_SCORES,
  DAILY_RETURNS: initialData.DAILY_RETURNS,
  ROLLING_PCA: initialData.ROLLING_PCA ?? [],
  PERIOD: null,
};

export function DataProvider({ children }) {
  const [rawData, setRawData] = useState(null);
  const [period, setPeriod] = useState({ start: null, end: null });
  const [benchmarkOverride, setBenchmarkOverride] = useState(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const data = useMemo(() => {
    if (!rawData) return SEEDED_DATA;
    try {
      return derivePcaResults(rawData, {
        start: period.start,
        end: period.end,
        benchmarkTicker: benchmarkOverride,
      });
    } catch (err) {
      console.error("derivePcaResults failed:", err);
      return SEEDED_DATA;
    }
  }, [rawData, period, benchmarkOverride]);

  const updateRawData = (parsed) => {
    setRawData(parsed);
    setPeriod({ start: null, end: null });
    setBenchmarkOverride(undefined);
    setError(null);
  };

  return (
    <DataContext.Provider value={{
      data,
      rawData,
      period,
      setPeriod,
      benchmarkTicker: benchmarkOverride === undefined ? rawData?.detectedBenchmark ?? null : benchmarkOverride,
      setBenchmarkOverride,
      updateRawData,
      isLoading, setIsLoading,
      error, setError,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) throw new Error("useData must be used within a DataProvider");
  return context;
}
