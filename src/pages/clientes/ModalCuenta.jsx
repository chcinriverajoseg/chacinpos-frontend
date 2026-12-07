import { useState, useEffect } from 'react'
import { X, Wallet, Banknote, CreditCard, ArrowLeftRight } from 'lucide-react'
import api from '../../api/axios'
import { clp, fechaHora } from '../../utils/formato'

const ETIQUETA = {
  cargo:     { texto: 'Compra fiada', clase: 'bg-red-50 text-red-700' },
  abono:     { texto: 'Abono',        clase: 'bg-green-50 text-green-700' },
  anulacion: { texto: 'Anulación',    clase: 'bg-purple-50 text-purple-700' },
}
const MEDIOS = [['efectivo', 'Efectivo', Banknote], ['tarjeta', 'Tarjeta', CreditCard], ['transferencia', 'Transf.', ArrowLeftRight]]

// Cuenta corriente (fiado) de un cliente: saldo, movimientos y registrar abonos
export default function ModalCuenta({ clienteId, onClose, onCambio }) {
  const [cliente, setCliente] = useState(null)
  const [movs, setMovs]       = useState([])
  const [monto, setMonto]     = useState('')
  const [medio, setMedio]     = useState('efectivo')
  const [nota, setNota]       = useState('')
  const [error, setError]     = useState('')
  const [ok, setOk]           = useState('')
  const [enviando, setEnviando] = useState(false)

  const cargar = () => api.get(`/clientes/${clienteId}/cuenta`)
    .then(r => { setCliente(r.data.cliente); setMovs(r.data.movimientos || []) })
    .catch(err => setError(err.response?.data?.error || 'No se pudo cargar la cuenta'))
  useEffect(() => { cargar() }, [clienteId])

  const saldo  = Number(cliente?.saldo || 0)
  const limite = Number(cliente?.limite_credito || 0)
  const num    = Math.round(parseFloat(monto) || 0)

  const abonar = async () => {
    setError(''); setOk('')
    if (num <= 0) return setError('Ingresa el monto')
    if (num > saldo) return setError(`No puede ser mayor a la deuda (${clp(saldo)})`)
    setEnviando(true)
    try {
      const { data } = await api.post(`/clientes/${clienteId}/abono`, { monto: num, medio, nota })
      setOk(`Abono de ${clp(num)} registrado${medio === 'efectivo' ? ' (entró a la caja)' : ''}. Nueva deuda: ${clp(data.saldo)}`)
      setMonto(''); setNota('')
      await cargar()
      onCambio?.()
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo registrar el abono')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 pt-5 pb-4 border-b border-gray-100 flex justify-between items-start">
          <div>
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2"><Wallet size={18} className="text-green-600"/> Cuenta de {cliente?.nombre || '…'}</h2>
            <p className="text-xs text-gray-500">{cliente?.telefono || ''}{cliente?.rut ? ` · RUT ${cliente.rut}` : ''}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X size={18}/></button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <div className={`rounded-xl p-4 ${saldo > 0 ? 'bg-red-50' : 'bg-green-50'}`}>
              <p className="text-xs text-gray-500">Debe</p>
              <p className={`text-2xl font-bold ${saldo > 0 ? 'text-red-600' : 'text-green-700'}`}>{clp(saldo)}</p>
            </div>
            <div className="rounded-xl p-4 bg-gray-50">
              <p className="text-xs text-gray-500">Límite de crédito</p>
              <p className="text-2xl font-bold text-gray-800">{limite > 0 ? clp(limite) : 'Sin límite'}</p>
              {limite > 0 && <p className="text-xs text-gray-500">Disponible: {clp(Math.max(0, limite - saldo))}</p>}
            </div>
          </div>

          {saldo > 0 && (
            <div className="border border-gray-100 rounded-xl p-4 space-y-3">
              <p className="text-sm font-semibold text-gray-800">Registrar abono (el cliente paga)</p>
              <div className="flex gap-2">
                {MEDIOS.map(([id, label, Icon]) => (
                  <button key={id} onClick={() => setMedio(id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-medium
                      ${medio === id ? 'bg-green-50 border-green-500 text-green-800' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                    <Icon size={14}/>{label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input type="number" min="0" value={monto} onChange={e => setMonto(e.target.value)} onWheel={e => e.currentTarget.blur()}
                  placeholder="Monto" className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-green-200"/>
                <button onClick={() => setMonto(String(saldo))}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-600 hover:bg-gray-50">Todo ({clp(saldo)})</button>
              </div>
              <input value={nota} onChange={e => setNota(e.target.value)} placeholder="Nota (opcional)"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"/>
              {medio === 'efectivo' && <p className="text-xs text-gray-500">El efectivo entra a la caja del turno (necesitas la caja abierta).</p>}
              <button onClick={abonar} disabled={enviando}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2 rounded-lg text-sm disabled:opacity-50">
                {enviando ? 'Guardando…' : 'Registrar abono'}
              </button>
            </div>
          )}
          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
          {ok && <p className="text-sm text-green-800 bg-green-50 px-3 py-2 rounded-lg">✓ {ok}</p>}

          <div>
            <p className="text-sm font-semibold text-gray-800 mb-2">Movimientos</p>
            {movs.length === 0 ? <p className="text-sm text-gray-400">Sin movimientos de fiado.</p> : (
              <table className="w-full text-xs">
                <thead className="text-gray-500 border-b border-gray-100">
                  <tr>
                    <th className="text-left py-2 font-medium">Fecha</th>
                    <th className="text-left py-2 font-medium">Movimiento</th>
                    <th className="text-left py-2 font-medium">Detalle</th>
                    <th className="text-right py-2 font-medium">Monto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {movs.map(m => {
                    const e = ETIQUETA[m.tipo] || { texto: m.tipo, clase: 'bg-gray-100' }
                    const suma = m.tipo === 'cargo'
                    return (
                      <tr key={m.id}>
                        <td className="py-2 text-gray-500 whitespace-nowrap">{fechaHora(m.created_at)}</td>
                        <td className="py-2"><span className={`px-2 py-0.5 rounded-full font-medium ${e.clase}`}>{e.texto}</span></td>
                        <td className="py-2 text-gray-600">
                          {[m.tipo === 'abono' && m.medio ? m.medio : null, m.nota].filter(Boolean).join(' · ')}
                          {m.usuario && <span className="text-gray-400"> · {m.usuario}</span>}
                        </td>
                        <td className={`py-2 text-right font-semibold ${suma ? 'text-red-600' : 'text-green-700'}`}>{suma ? '+' : '−'}{clp(m.monto)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
