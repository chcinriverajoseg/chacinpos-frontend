import api from '../api/axios'

// ─── Modo sin internet ───────────────────────────────────────────────────────
// Si se corta la conexión, la caja sigue vendiendo: la venta queda en una cola en este equipo
// y se envía sola cuando vuelve internet. Cada venta lleva su id_operacion, así que el servidor
// nunca la registra dos veces aunque se envíe de nuevo.

const CLAVE_COLA = 'chacinpos-pendientes'
const claveCatalogo = (negocioId) => `chacinpos-catalogo-${negocioId || 0}`
const EVENTO = 'chacinpos-cola'

const leerJSON = (clave, defecto) => {
  try { return JSON.parse(localStorage.getItem(clave)) ?? defecto } catch { return defecto }
}
const guardarJSON = (clave, valor) => {
  try { localStorage.setItem(clave, JSON.stringify(valor)); return true } catch { return false }
}

// ¿El error es por falta de conexión (o servidor caído), y no porque el servidor rechazó la venta?
export function esErrorDeRed(err) {
  if (!err) return false
  if (!err.response) return true                                   // sin respuesta: red caída o tiempo agotado
  return [502, 503, 504].includes(err.response.status)              // servidor despertando o caído
}

// ── Productos guardados para poder vender sin conexión ──
export const guardarCatalogo = (negocioId, productos) =>
  guardarJSON(claveCatalogo(negocioId), { guardado: Date.now(), productos })
export const leerCatalogo = (negocioId) => leerJSON(claveCatalogo(negocioId), null)

// ── Cola de ventas pendientes ──
const leerCola = () => leerJSON(CLAVE_COLA, [])
const guardarCola = (cola) => {
  const ok = guardarJSON(CLAVE_COLA, cola)
  window.dispatchEvent(new Event(EVENTO))
  return ok
}

export function agregarPendiente(venta) {
  const cola = leerCola()
  if (cola.some(v => v.id_operacion === venta.id_operacion)) return true
  return guardarCola([...cola, { ...venta, estado: 'pendiente', error: null }])
}

// Solo las de este usuario: cada venta pertenece al turno de quien la hizo
export const pendientesDe = (usuarioId) => leerCola().filter(v => v.usuario_id === usuarioId)

export function quitarPendiente(idOperacion) {
  guardarCola(leerCola().filter(v => v.id_operacion !== idOperacion))
}

function actualizarPendiente(idOperacion, cambios) {
  guardarCola(leerCola().map(v => v.id_operacion === idOperacion ? { ...v, ...cambios } : v))
}

export const reintentarPendiente = (idOperacion) => actualizarPendiente(idOperacion, { estado: 'pendiente', error: null })

export function alCambiarCola(fn) {
  const manejador = () => fn()
  window.addEventListener(EVENTO, manejador)
  window.addEventListener('storage', manejador)     // otra pestaña del mismo equipo
  return () => { window.removeEventListener(EVENTO, manejador); window.removeEventListener('storage', manejador) }
}

// ── Envío ──
let enviando = false

// Envía las ventas pendientes de este usuario, de la más antigua a la más nueva.
// Si falla la red, se detiene y se reintenta más tarde. Si el servidor rechaza una venta
// (por ejemplo, la caja ya estaba cerrada), queda marcada con el motivo para revisarla.
export async function sincronizar(usuarioId) {
  if (enviando || !usuarioId) return { enviadas: 0 }
  enviando = true
  let enviadas = 0
  try {
    const cola = pendientesDe(usuarioId).filter(v => v.estado === 'pendiente')
    for (const v of cola) {
      try {
        await api.post('/ventas', v.cuerpo, { timeout: 20000 })
        quitarPendiente(v.id_operacion)
        enviadas++
      } catch (err) {
        if (esErrorDeRed(err)) break
        if (err.response?.status === 401) break       // sesión vencida: se envía al volver a ingresar
        actualizarPendiente(v.id_operacion, {
          estado: 'error',
          error: err.response?.data?.error || 'El servidor no aceptó la venta',
        })
      }
    }
  } finally {
    enviando = false
  }
  // Avisa a las pantallas abiertas (por ejemplo, Caja) para que vuelvan a cargar sus números
  if (enviadas > 0) window.dispatchEvent(new Event('chacinpos-sincronizado'))
  return { enviadas }
}

// Número provisional para el ticket mientras la venta no tiene folio
export const folioProvisional = (idOperacion) => 'P-' + String(idOperacion).replace(/-/g, '').slice(0, 6).toUpperCase()

// ── Datos del negocio para el ticket, guardados para imprimir sin conexión ──
const claveConfig = (negocioId) => `chacinpos-config-${negocioId || 0}`
export const guardarConfigLocal = (negocioId, config) => guardarJSON(claveConfig(negocioId), config)
export const leerConfigLocal = (negocioId) => leerJSON(claveConfig(negocioId), null)
