import { useEffect, useState } from 'react'
import { WifiOff, RefreshCw, AlertTriangle, X } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { useEnLinea, usePendientes } from '../../utils/useConexion'
import { sincronizar, quitarPendiente, reintentarPendiente } from '../../utils/offline'
import { clp } from '../../utils/formato'

// Aviso de conexión y envío automático de las ventas hechas sin internet
export default function BarraConexion() {
  const user = useStore(s => s.user)
  const enLinea = useEnLinea()
  const pendientes = usePendientes(user?.id)
  const [enviando, setEnviando] = useState(false)
  const [verErrores, setVerErrores] = useState(false)

  const porEnviar = pendientes.filter(v => v.estado === 'pendiente')
  const conError = pendientes.filter(v => v.estado === 'error')

  const enviar = async () => {
    if (!navigator.onLine || !user?.id) return
    setEnviando(true)
    try { await sincronizar(user.id) } finally { setEnviando(false) }
  }

  // Envía apenas vuelve internet, al entrar y cada 30 segundos mientras haya pendientes
  useEffect(() => {
    if (!enLinea || porEnviar.length === 0) return
    enviar()
    const t = setInterval(enviar, 30000)
    return () => clearInterval(t)
  }, [enLinea, porEnviar.length, user?.id])

  if (enLinea && pendientes.length === 0) return null

  return (
    <>
      {!enLinea && (
        <div className="bg-orange-50 border-b border-orange-200 px-4 py-2 text-xs sm:text-sm text-orange-900 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <WifiOff size={15}/>
          <span><strong>Sin conexión.</strong> Puedes seguir vendiendo: las ventas se guardan en este equipo.</span>
          {porEnviar.length > 0 && <span className="font-semibold">{porEnviar.length} por enviar</span>}
        </div>
      )}
      {enLinea && porEnviar.length > 0 && (
        <div className="bg-blue-50 border-b border-blue-200 px-4 py-2 text-xs sm:text-sm text-blue-900 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <RefreshCw size={14} className={enviando ? 'animate-spin' : ''}/>
          <span>{enviando ? 'Enviando' : 'Quedan'} {porEnviar.length} {porEnviar.length === 1 ? 'venta hecha' : 'ventas hechas'} sin conexión.</span>
          {!enviando && <button onClick={enviar} className="font-semibold underline">Enviar ahora</button>}
        </div>
      )}
      {conError.length > 0 && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2 text-xs sm:text-sm text-red-800 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <AlertTriangle size={14}/>
          <span>{conError.length} {conError.length === 1 ? 'venta sin conexión no se pudo registrar' : 'ventas sin conexión no se pudieron registrar'}.</span>
          <button onClick={() => setVerErrores(true)} className="font-semibold underline">Revisar</button>
        </div>
      )}

      {verErrores && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="font-semibold text-gray-900">Ventas sin conexión con problemas</h2>
                <p className="text-xs text-gray-500 mt-0.5">El servidor no las aceptó. Corrige el motivo (por ejemplo, abre la caja) y vuelve a intentar.</p>
              </div>
              <button onClick={() => setVerErrores(false)} className="text-gray-400 hover:text-gray-600"><X size={18}/></button>
            </div>
            {conError.length === 0 && <p className="text-sm text-gray-500">No quedan ventas con problemas.</p>}
            {conError.map(v => (
              <div key={v.id_operacion} className="border border-gray-200 rounded-xl p-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">{new Date(v.creada_en).toLocaleString('es-CL')}</span>
                  <span className="font-semibold">{clp(v.total)}</span>
                </div>
                <p className="text-xs text-red-700 bg-red-50 rounded px-2 py-1">{v.error}</p>
                <div className="flex gap-2">
                  <button onClick={() => { reintentarPendiente(v.id_operacion); setTimeout(enviar, 100) }}
                    className="flex-1 text-sm border border-gray-200 rounded-lg py-1.5 hover:bg-gray-50">Reintentar</button>
                  <button onClick={() => {
                    if (confirm(`¿Descartar esta venta de ${clp(v.total)}? No quedará registrada en el sistema ni en la caja. Hazlo solo si ya la anotaste o la ingresaste de nuevo.`)) {
                      quitarPendiente(v.id_operacion)
                    }
                  }} className="flex-1 text-sm border border-red-200 text-red-700 rounded-lg py-1.5 hover:bg-red-50">Descartar</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
