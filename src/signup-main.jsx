import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AppSignup from './AppSignup.jsx'
import './index.css'

const rootElement = document.getElementById('root')

if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <AppSignup />
    </StrictMode>
  )
}



