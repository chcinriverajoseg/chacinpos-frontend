import { useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { RefreshCw, X } from 'lucide-react'

// Cada cuánto se revisa si hay una versión nueva publicada
const REVISAR_CADA_MS = 15 * 60 * 1000

// Aviso que aparece cuando hay una versión nueva de ChacinPOS.
// No recarga sola para no borrar un pedido a medio cobrar: el usuario elige cuándo.
export default function AvisoActualizacion() {
  const {
    needRefresh: [hayNueva, setHayNueva],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registro) {
      if (!registro) return
      // Revisar periódicamente y cada vez que se vuelve a la pestaña
      setInterval(() => registro.update(), REVISAR_CADA_MS)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registro.update()
      })
    },
  })

  const [actualizando, setActualizando] = useState(false)

  const actualizar = async () => {
    setActualizando(true)
    try {
      await updateServiceWorker(true)
    } catch (e) {
      console.error('Error al actualizar:', e)
    }
    // Respaldo: si la página no se recargó sola (por ejemplo, después de Ctrl+Shift+R), recargarla
    setTimeout(() => window.location.reload(), 1500)
  }

  if (!hayNueva) return null

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm bg-gray-900 text-white rounded-xl shadow-lg p-4 flex items-start gap-3">
      <RefreshCw size={18} className="mt-0.5 shrink-0 text-green-400"/>
      <div className="flex-1">
        <p className="text-sm font-medium">Hay una versión nueva de ChacinPOS</p>
        <p className="text-xs text-gray-300 mt-0.5">Termina la venta en curso y luego actualiza.</p>
        <button onClick={actualizar} disabled={actualizando}
          className="mt-3 px-3 py-1.5 bg-green-600 hover:bg-green-700 rounded-lg text-sm font-medium">
          {actualizando ? 'Actualizando…' : 'Actualizar ahora'}
        </button>
      </div>
      <button onClick={() => setHayNueva(false)} className="text-gray-400 hover:text-white" title="Más tarde">
        <X size={16}/>
      </button>
    </div>
  )
}
