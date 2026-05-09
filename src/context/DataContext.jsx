import { createContext, useContext, useState } from "react";
import * as initialData from "../data/stockData";

const DataContext = createContext();

export function DataProvider({ children }) {
  const [data, setData] = useState(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const updateData = (newData) => {
    setData(newData);
    setError(null);
  };

  return (
    <DataContext.Provider value={{ data, updateData, isLoading, setIsLoading, error, setError }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
}
