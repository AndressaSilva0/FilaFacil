import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import { QueueProvider } from './context/QueueContext'
import { ToastProvider } from './context/ToastContext'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <QueueProvider>
        <App />
      </QueueProvider>
    </ToastProvider>
  </StrictMode>,
)

