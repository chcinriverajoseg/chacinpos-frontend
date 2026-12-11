import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { Analytics } from '@vercel/analytics/react'

// Vercel Web Analytics (sin cookies): solo cuenta visitas a las páginas públicas,
// nunca las pantallas internas de los negocios ni el panel /admin
const PAGINAS_PUBLICAS = ['/', '/login', '/terminos', '/privacidad']
function soloPublicas(evento) {
  const url = new URL(evento.url)
  if (!PAGINAS_PUBLICAS.includes(url.pathname)) return null
  return { ...evento, url: url.origin + url.pathname }   // sin parámetros en la dirección
}

// Las versiones anteriores guardaban respuestas de la API en el equipo: se borran
if ('caches' in window) caches.delete('api-cache').catch(() => {})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <Analytics beforeSend={soloPublicas} />
  </StrictMode>,
)
