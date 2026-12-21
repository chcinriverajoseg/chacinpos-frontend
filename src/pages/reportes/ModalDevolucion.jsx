import { useEffect, useMemo, useState } from 'react'
import { X, RotateCcw } from 'lucide-react'
import api from '../../api/axios'
import { clp, fechaHora, leerNumero, redondearEfectivo } from '../../utils/formato'

const MEDIOS = [
  { id: 'efectivo',      label: 'Efectivo' },
  { id: 'tarjeta',       label: 'Tarjeta' },
  { id: 'transferencia', label: 'Transferencia' },
]
const NOMBRE_MEDIO = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia', fiado: 'Cuenta del cliente' }
const TOL = 0.0005

// Cantidad en el formato del producto
const unidad = (tipo) => (tipo === 'kilo' ? 'kg' : tipo === 'peso' ? 'g' : 'un.')
const fmtCant = (n, tipo) => {
  const v = Math.round(Number(n) * 1000) / 1000
  return `${v.toLocaleString('es-CL')} ${unidad(tipo)}`
}

// Devolución parcial o total de una venta
export default function ModalDevolucion({ venta, onClose, onHecho }) {
  const [datos, setDatos]       = useState(null)
  const [error, setError]       = useState('')
  const [cant, setCant]         = useState({})      // { venta_item_id: texto }
  const [medio, setMedio]       = useState('efectivo')
  const [repone, setRepone]     = useState(true)
  const [motivo, setMotivo]     = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    api.get(`/ventas/${venta.id}`)
      .then(({ data }) => {
        setDatos(data)
        // Medio sugerido: el mismo con que pagó (si fue fiado, a su cuenta)
        const medios = (data.pagos || []).map(p => p.medio)
        if (data.fiado > 0 && medios.length === 1) setMedio('fiado')
        else if (medios.length === 1 && medios[0] !== 'fiado') setMedio(medios[0])
      })
      .catch(e => setError(e.response?.data?.error || 'No se pudo cargar la venta'))
  }, [venta.id])

  const items = datos?.items || []
  const queda = (i) => Math.max(0, Number(i.cantidad) - Number(i.devuelto || 0))

  // Monto estimado (el servidor hace el mismo cálculo)
  const lineas = useMemo(() => items.map(i => {
    const n = leerNumero(cant[i.id] ?? '', { cantidad: true })
    const ok = Number.isFinite(n) && n > 0
    const q = queda(i)
    const valida = ok && n <= q + TOL && (i.tipo !== 'unidad' || Number.isInteger(n))
    const monto = valida ? Math.round(Number(i.total) * n / Number(i.cantidad)) : 0
    return { item: i, n: ok ? n : 0, valida, invalida: ok && !valida, monto }
  }), [items, cant])
  const elegidas = lineas.filter(l => l.valida)
  const total = elegidas.reduce((s, l) => s + l.monto, 0)
  const hayInvalidas = lineas.some(l => l.invalida)
  const entrega = medio === 'efectivo' ? redondearEfectivo(total) : total
  const pendiente = items.some(i => queda(i) > TOL)

  const todo = () => setCant(Object.fromEntries(items.filter(i => queda(i) > TOL).map(i => [i.id, String(Math.round(queda(i) * 1000) / 1000).replace('.', ',')])))

  const confirmar = async () => {
    setError('')
    if (elegidas.length === 0) return setError('Escribe cuánto devuelve de al menos un producto')
    if (hayInvalidas) return setError('Revisa las cantidades marcadas en rojo')
    if (motivo.trim().length < 3) return setError('Escribe el motivo de la devolución')
    setEnviando(true)
    try {
      const { data } = await api.post(`/ventas/${venta.id}/devolucion`, {
        items: elegidas.map(l => ({ venta_item_id: l.item.id, cantidad: l.n })),
        motivo: motivo.trim(), medio, repone_stock: repone,
      })
      onHecho(data.mensaje)
    } catch (e) {
      setError(e.response?.data?.error || 'No se pudo registrar la devolución')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white sm:rounded-2xl rounded-t-2xl shadow-xl w-full max-w-lg max-h-[92vh] flex flex-col">
        <div className="flex items-start justify-between p-5 pb-3">
          <div>
            <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2"><RotateCcw size={18} className="text-green-600"/> Devolución · folio #{venta.folio}</h3>
            <p className="text-sm text-gray-500">{clp(venta.total)} · {fechaHora(venta.created_at)}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18}/></button>
        </div>

        <div className="px-5 overflow-y-auto space-y-4 pb-2">
          {!datos && !error && <div className="py-8 flex justify-center"><div className="w-6 h-6 border-4 border-green-600 border-t-transparent rounded-full animate-spin"/></div>}

          {datos && (
            <>
              {datos.devoluciones?.length > 0 && (
                <div className="text-xs bg-gray-50 rounded-lg p-3 space-y-1">
                  <p className="font-medium text-gray-700">Devoluciones anteriores</p>
                  {datos.devoluciones.map(d => (
                    <p key={d.id} className="text-gray-500">
                      N°{d.numero} · {fechaHora(d.created_at)} · {clp(d.total)} ({NOMBRE_MEDIO[d.medio]}) · "{d.motivo}"
                    </p>
                  ))}
                </div>
              )}

              {!pendiente ? (
                <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-4 text-center">Ya se devolvió todo lo de esta venta.</p>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-700">¿Qué devuelve?</p>
                    <button onClick={todo} className="text-xs font-medium text-green-700 hover:underline">Devolver todo</button>
                  </div>
                  <div className="border border-gray-100 rounded-xl divide-y divide-gray-50">
                    {lineas.map(({ item: i, invalida, monto }) => {
                      const q = queda(i)
                      return (
                        <div key={i.id} className={`flex items-center gap-3 px-3 py-2.5 ${q <= TOL ? 'opacity-50' : ''}`}>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-900 truncate">{i.nombre}</p>
                            <p className="text-xs text-gray-400">
                              Vendido {fmtCant(i.cantidad, i.tipo)}{Number(i.devuelto) > 0 ? ` · devuelto ${fmtCant(i.devuelto, i.tipo)}` : ''}
                            </p>
                          </div>
                          {q > TOL ? (
                            <div className="text-right">
                              <div className="flex items-center gap-1.5">
                                <input inputMode="decimal" value={cant[i.id] ?? ''} placeholder="0"
                                  onChange={e => setCant(c => ({ ...c, [i.id]: e.target.value }))}
                                  className={`w-20 text-right border rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 ${invalida ? 'border-red-300 focus:ring-red-200' : 'border-gray-200 focus:ring-green-500'}`}/>
                                <span className="text-xs text-gray-400 w-6">{unidad(i.tipo)}</span>
                              </div>
                              <p className={`text-xs mt-0.5 ${invalida ? 'text-red-600' : 'text-gray-500'}`}>
                                {invalida ? `máx. ${fmtCant(q, i.tipo)}` : monto > 0 ? clp(monto) : ''}
                              </p>
                            </div>
                          ) : <span className="text-xs text-gray-400">Devuelto</span>}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {pendiente && (
                <>
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">¿Cómo le devuelve el dinero?</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[...MEDIOS, ...(datos.fiado > 0 ? [{ id: 'fiado', label: 'A su cuenta' }] : [])].map(m => (
                        <button key={m.id} onClick={() => setMedio(m.id)}
                          className={`px-2 py-2 rounded-lg border text-sm font-medium ${medio === m.id ? 'border-green-500 bg-green-50 text-green-800' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                          {m.label}
                        </button>
                      ))}
                    </div>
                    {medio === 'efectivo' && <p className="text-xs text-gray-500 mt-1.5">Sale de tu caja abierta y se descuenta en el cierre.</p>}
                    {medio === 'fiado' && <p className="text-xs text-gray-500 mt-1.5">Se descuenta de lo que el cliente debe.</p>}
                  </div>

                  <label className="flex items-start gap-2.5 text-sm text-gray-700 cursor-pointer">
                    <input type="checkbox" checked={repone} onChange={e => setRepone(e.target.checked)} className="mt-0.5 w-4 h-4 accent-green-600"/>
                    <span>Devolver los productos al stock
                      <span className="block text-xs text-gray-400">Desmárcalo si el producto viene dañado o no se puede volver a vender.</span>
                    </span>
                  </label>

                  <div>
                    <label className="text-sm font-medium text-gray-700">Motivo</label>
                    <input value={motivo} onChange={e => setMotivo(e.target.value)}
                      placeholder="Ej: producto vencido, se cobró de más, cliente se arrepintió"
                      className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"/>
                  </div>
                </>
              )}
            </>
          )}
          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-2.5">{error}</p>}
        </div>

        <div className="p-5 pt-3 border-t border-gray-100 flex items-center gap-3">
          <div className="flex-1">
            {total > 0 && <>
              <p className="text-xs text-gray-500">{medio === 'efectivo' ? 'Entregar en efectivo' : medio === 'fiado' ? 'Se descuenta de su cuenta' : 'A devolver'}</p>
              <p className="text-lg font-semibold text-gray-900">{clp(entrega)}</p>
            </>}
          </div>
          <button onClick={onClose} disabled={enviando}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancelar</button>
          {pendiente && datos && (
            <button onClick={confirmar} disabled={enviando}
              className="px-4 py-2 text-sm text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-60">
              {enviando ? 'Guardando…' : 'Registrar devolución'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
