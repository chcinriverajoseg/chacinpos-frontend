import { useEffect, useState } from 'react'
import { X, FileText, Printer, Check } from 'lucide-react'
import api from '../../api/axios'
import { clp } from '../../utils/formato'
import { imprimirCotizacion } from '../../utils/cotizacion'
import { useStore } from '../../store/useStore'

// Guardar el pedido actual como cotización (los precios los calcula el servidor)
export default function ModalCotizacion({ carro, descuentoTotal, listaPrecio, onClose, onGuardada }) {
  const negocio = useStore(s => s.negocio)
  const [clientes, setClientes] = useState([])
  const [clienteId, setClienteId] = useState('')
  const [cli, setCli] = useState({ nombre: '', rut: '', email: '', telefono: '' })
  const [validez, setValidez] = useState(15)
  const [notas, setNotas] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [guardada, setGuardada] = useState(null)

  useEffect(() => {
    api.get('/clientes').then(r => setClientes(r.data.clientes || [])).catch(() => {})
  }, [])

  const elegirCliente = (id) => {
    setClienteId(id)
    const c = clientes.find(x => String(x.id) === String(id))
    if (c) setCli({ nombre: c.nombre || '', rut: c.rut || '', email: c.email || '', telefono: c.telefono || '' })
  }

  const guardar = async () => {
    setError('')
    setEnviando(true)
    try {
      const { data } = await api.post('/cotizaciones', {
        items: carro.map(i => ({ id: i.id, nombre: i.nombre, cantidad: i.cantidad, descuento: i.descuento || null })),
        descuento_total: descuentoTotal || null,
        lista_precio_id: listaPrecio?.id || null,
        cliente_id: clienteId || null,
        cliente: cli,
        validez_dias: Number(validez) || 15,
        notas,
      })
      setGuardada(data.cotizacion)
    } catch (e) {
      setError(e.response?.data?.error || 'No se pudo guardar la cotización')
    } finally {
      setEnviando(false)
    }
  }

  const campo = (k, ph, tipo = 'text') => (
    <input type={tipo} value={cli[k]} onChange={e => setCli(c => ({ ...c, [k]: e.target.value }))} placeholder={ph}
      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"/>
  )

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white sm:rounded-2xl rounded-t-2xl shadow-xl w-full max-w-md max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 pb-3">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2"><FileText size={18} className="text-green-600"/> Guardar cotización</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18}/></button>
        </div>

        {guardada ? (
          <div className="px-5 pb-5 space-y-4">
            <div className="bg-green-50 border border-green-100 rounded-xl p-4 text-center">
              <Check className="mx-auto text-green-600 mb-1"/>
              <p className="font-semibold text-green-900">Cotización N°{guardada.numero} guardada</p>
              <p className="text-sm text-green-800">{clp(guardada.total)} · válida {guardada.validez_dias} días</p>
            </div>
            <button onClick={() => imprimirCotizacion({ negocio, cot: guardada })}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-gray-200 text-sm font-medium hover:bg-gray-50">
              <Printer size={16}/> Imprimir o guardar PDF
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => onGuardada(false)} className="py-2.5 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50">Seguir con el pedido</button>
              <button onClick={() => onGuardada(true)} className="py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700">Vaciar pedido</button>
            </div>
          </div>
        ) : (
          <div className="px-5 pb-5 space-y-3">
            <p className="text-sm text-gray-500">{carro.length} {carro.length === 1 ? 'producto' : 'productos'}{listaPrecio ? ` · lista ${listaPrecio.nombre}` : ''}. Después la puedes cargar en el punto de venta y cobrarla.</p>
            {clientes.length > 0 && (
              <select value={clienteId} onChange={e => elegirCliente(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white">
                <option value="">Cliente registrado (opcional)</option>
                {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}{c.rut ? ` · ${c.rut}` : ''}</option>)}
              </select>
            )}
            {campo('nombre', 'Nombre o razón social')}
            <div className="grid grid-cols-2 gap-2">{campo('rut', 'RUT')}{campo('telefono', 'Teléfono')}</div>
            {campo('email', 'Email', 'email')}
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-600">Válida por</span>
              <input type="number" min="1" max="90" value={validez} onChange={e => setValidez(e.target.value)}
                className="w-20 px-2 py-1.5 border border-gray-200 rounded-lg text-sm text-right"/>
              <span className="text-gray-600">días</span>
            </div>
            <textarea value={notas} onChange={e => setNotas(e.target.value)} rows={2} placeholder="Observaciones (opcional): forma de pago, entrega…"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"/>
            {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-2.5">{error}</p>}
            <button onClick={guardar} disabled={enviando}
              className="w-full py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-60">
              {enviando ? 'Guardando…' : 'Guardar cotización'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
