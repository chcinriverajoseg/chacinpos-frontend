import { useStore } from '../store/useStore'

// ─── Plan del negocio en el navegador ────────────────────────────────────────
// Solo sirve para ocultar o avisar: el servidor es el que realmente bloquea.
export const WHATSAPP = '56944019952'
export const linkWhatsApp = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`

// Mientras no se sabe el plan, se muestra todo (el servidor igual rechaza lo que no corresponde)
export const incluye = (plan, funcion) => !plan || plan[funcion] !== false

export function usePlan() {
  const plan = useStore(s => s.plan)
  return { plan, incluye: (funcion) => incluye(plan, funcion) }
}

// Cuando alguien toca algo que su plan no incluye
export function avisoPro(funcion) {
  if (window.confirm(`${funcion} es parte del plan Pro.\n\n¿Quieres escribirnos por WhatsApp para cambiarte de plan?`)) {
    window.open(linkWhatsApp('Hola, quiero cambiarme al plan Pro de ChacinPOS.'), '_blank', 'noopener')
  }
}
