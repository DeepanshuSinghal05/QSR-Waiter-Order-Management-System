import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AppDashboard from './AppDashboard.jsx'
import './index.css'

const rootElement = document.getElementById('root')

if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <AppDashboard />
    </StrictMode>
  )
}



