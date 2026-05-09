import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
/* index.css intentionally unused — all styles in App.css */
import App from './App.jsx'
import { DataProvider } from './context/DataContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <DataProvider>
      <App />
    </DataProvider>
  </StrictMode>,
)
