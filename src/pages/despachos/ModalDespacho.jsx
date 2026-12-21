import { useState } from 'react'
import { X, Truck } from 'lucide-react'
import api from '../../api/axios'

// Crear un despacho: desde Reportes (venta ya elegida) o desde Despachos (por folio)
export default function ModalDespacho({ venta = null, onClose, onCreado }) {
  const [f, setF] = useState({ folio: '', direccion: '', comuna: '', contacto: venta?.cliente_nombre && venta.cliente_nombre !== 'Consumidor final' ? venta.cliente_nombre : '', telefono: '', fecha_programada: '', notas: '' })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const campo = (k, ph, extra = {}) => (
    <input value={f[k]} onChange={e => setF(x => ({ ...x, [k]: e.target.value }))} placeholder={ph} {...extra}
      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"/>
  )
  const guardar = async () => {
    setError(''); setEnviando(true)
    try {
      const { data } = await api.post('/despachos', venta ? { ...f, venta_id: venta.id } : f)
      onCreado(data.mensaje)
    } catch (e) { setError(e.response?.data?.error || 'No se pudo crear el despacho') }
    finally { setEnviando(false) }
  }
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white sm:rounded-2xl rounded-t-2xl shadow-xl w-full max-w-md max-h-[92vh] overflow-y-auto p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2"><Truck size={18} className="text-green-600"/> Nuevo despacho{venta ? ` · folio #${venta.folio}` : ''}</h3>
          <button onClick={onClose} className="text-gray-400"><X size={18}/></button>
        </div>
        {!venta && <label className="block text-sm text-gray-600">Folio de la venta{campo('folio', 'Ej: 1356', { inputMode: 'numeric' })}</label>}
        {campo('direccion', 'Dirección de entrega *')}
        <div className="grid grid-cols-2 gap-2">{campo('comuna', 'Comuna')}{campo('fecha_programada', '', { type: 'date' })}</div>
        <div className="grid grid-cols-2 gap-2">{campo('contacto', 'Quién recibe')}{campo('telefono', 'Teléfono', { inputMode: 'tel' })}</div>
        {campo('notas', 'Notas: depto, horario, referencia…')}
        <p className="text-xs text-gray-400">Se genera una guía de despacho interna con la dirección de entrega.</p>
        {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-2.5">{error}</p>}
        <button onClick={guardar} disabled={enviando}
          className="w-full py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-60">
          {enviando ? 'Guardando…' : 'Crear despacho'}
        </button>
      </div>
    </div>
  )
}
