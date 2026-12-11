// ─── Contador de interesados ─────────────────────────────────────────────────
// Avisa al servidor cuando alguien toca un enlace de WhatsApp en la página de venta
// o en la demo. No guarda quién fue: solo suma uno al contador del día.
const API = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

export function registrarInteres(origen) {
  try {
    fetch(`${API}/publico/whatsapp/${origen}`, { method: 'POST', keepalive: true, mode: 'no-cors' }).catch(() => {})
  } catch { /* nunca debe molestar al visitante */ }
}

// Para usar en onClick de un contenedor: registra si el clic fue en un enlace a WhatsApp
export const alTocarWhatsApp = (origen) => (e) => {
  if (e.target.closest?.('a[href^="https://wa.me/"]')) registrarInteres(origen)
}
