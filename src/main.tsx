import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { DynamicIslandToastProvider } from './components/DynamicIslandToast.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DynamicIslandToastProvider>
      <App />
    </DynamicIslandToastProvider>
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined)
  })
}
