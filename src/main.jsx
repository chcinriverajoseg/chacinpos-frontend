import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Las versiones anteriores guardaban respuestas de la API en el equipo: se borran
if ('caches' in window) caches.delete('api-cache').catch(() => {})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
