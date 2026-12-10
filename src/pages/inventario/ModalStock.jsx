import { useState, useEffect } from 'react'
import { X, TrendingDown, ClipboardCheck, History } from 'lucide-react'
import api from '../../api/axios'
import { clp, fechaHora } from '../../utils/formato'
import { usePlan } from '../../utils/plan'

const MOTIVOS_MERMA = ['Hueso y grasa (despostado)', 'Vencido', 'Dañado / mal estado', 'Consumo interno', 'Pérdida / robo']
const ETIQUETA = {
  venta:       { texto: 'Venta',        clase: 'bg-blue-50 text-blue-700' },
  anulacion:   { texto: 'Anulación',    clase: 'bg-purple-50 text-purple-700' },
  compra:      { texto: 'Compra',       clase: 'bg-green-50 text-green-700' },
  merma:       { texto: 'Merma',        clase: 'bg-red-50 text-red-700' },
  ajuste:      { texto: 'Ajuste',       clase: 'bg-amber-50 text-amber-700' },
  importacion: { texto: 'Importación',  clase: 'bg-gray-100 text-gray-700' },
  inicial:     { texto: 'Stock inicial', clase: 'bg-gray-100 text-gray-700' },
  edicion:     { texto: 'Edición',      clase: 'bg-gray-100 text-gray-700' },
}

// Mermas, ajuste por conteo e historial de movimientos de un producto
export default function ModalStock({ producto, onClose, onCambio }) {
  // Plan Básico: solo el ajuste por conteo (mermas e historial son del plan Pro)
  const conMermas = usePlan().incluye('mermas')
  const [tab, setTab]           = useState(conMermas ? 'merma' : 'ajuste')
  const [cantidad, setCantidad] = useState('')
  const [motivo, setMotivo]     = useState('')
  const [error, setError]       = useState('')
  const [ok, setOk]             = useState('')
  const [enviando, setEnviando] = useState(false)
  const [stock, setStock]       = useState(Number(producto.stock))
  const [movs, setMovs]         = useState(null)
  const [confirmar, setConfirmar] = useState(false)   // diferencia muy grande: pedir segundo clic

  const unidad = producto.tipo === 'unidad' ? 'uds' : 'kg'
  const fmt = (n) => Number(n).toLocaleString('es-CL', { maximumFractionDigits: 3 })
  const num = parseFloat(String(cantidad).replace(',', '.'))
  const costo = Number(producto.costo) || 0

  const cargarHistorial = () => {
    api.get(`/productos/${producto.id}/movimientos`)
      .then(r => setMovs(r.data.movimientos || []))
      .catch(() => setMovs([]))
  }
  useEffect(() => { if (tab === 'historial' && movs === null) cargarHistorial() }, [tab])

  const cambiarTab = (t) => { setTab(t); setCantidad(''); setMotivo(''); setError(''); setOk(''); setConfirmar(false) }

  const guardar = async () => {
    setError(''); setOk('')
    if (!Number.isFinite(num) || num < 0 || (tab === 'merma' && num === 0)) return setError('Ingresa una cantidad válida')
    if (tab === 'merma' && num > stock) return setError(`No puede ser mayor al stock (${fmt(stock)} ${unidad})`)
    if (motivo.trim().length < 3) return setError('Escribe el motivo')
    // Un cambio muy grande suele ser un error de tipeo (7050 en vez de 705): se pide confirmar
    const cambio = tab === 'merma' ? num : Math.abs(num - stock)
    const grande = cambio > Math.max(10, stock * 0.5)
    if (grande && !confirmar) {
      setConfirmar(true)
      return setError(`Es un cambio muy grande (${tab === 'merma' ? '−' : num - stock > 0 ? '+' : '−'}${fmt(cambio)} ${unidad}). Revisa el número y presiona de nuevo para confirmar.`)
    }
    setConfirmar(false)
    setEnviando(true)
    try {
      const body = tab === 'merma'
        ? { tipo: 'merma', cantidad: num, motivo: motivo.trim() }
        : { tipo: 'ajuste', stock_real: num, motivo: motivo.trim() }
      const { data } = await api.post(`/productos/${producto.id}/ajuste`, body)
      setStock(Number(data.stock))
      setOk(tab === 'merma'
        ? `Merma registrada: −${fmt(num)} ${unidad} (${clp(data.costo)} a costo). Stock: ${fmt(data.stock)} ${unidad}`
        : `Stock ajustado a ${fmt(data.stock)} ${unidad} (${data.delta > 0 ? '+' : ''}${fmt(data.delta)})`)
      setCantidad(''); setMotivo(''); setMovs(null)
      onCambio()
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar')
    } finally {
      setEnviando(false)
    }
  }

  const input = 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200'
  const diferencia = tab === 'ajuste' && Number.isFinite(num) ? num - stock : null

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 pt-5 pb-3 flex justify-between items-start">
          <div>
            <h2 className="text-base font-semibold text-gray-900">{producto.emoji} {producto.nombre}</h2>
            <p className="text-sm text-gray-500">Stock actual: <span className="font-semibold text-gray-900">{fmt(stock)} {unidad}</span>
              {costo > 0 && <span className="text-gray-400"> · costo {clp(costo)}/{producto.tipo === 'unidad' ? 'ud' : 'kg'}</span>}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X size={18}/></button>
        </div>

        <div className="px-6 flex gap-1 border-b border-gray-100">
          {[['merma', 'Registrar merma', TrendingDown], ['ajuste', 'Ajuste por conteo', ClipboardCheck], ['historial', 'Historial', History]]
            .filter(([id]) => conMermas || id === 'ajuste').map(([id, label, Icon]) => (
            <button key={id} onClick={() => cambiarTab(id)}
              className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 -mb-px
                ${tab === id ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <Icon size={14}/>{label}
            </button>
          ))}
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {tab !== 'historial' && <>
            <p className="text-xs text-gray-500">
              {tab === 'merma'
                ? 'Producto que se pierde y no se vende: se descuenta del stock y queda registrado con su costo.'
                : 'Cuenta (o pesa) lo que hay realmente y escríbelo: el sistema corrige el stock a ese valor.'}
            </p>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                {tab === 'merma' ? `Cantidad perdida (${unidad})` : `Stock contado (${unidad})`}
              </label>
              <input type="number" step="0.001" min="0" autoFocus value={cantidad}
                onChange={e => { setCantidad(e.target.value); setConfirmar(false); setError('') }} onWheel={e => e.currentTarget.blur()}
                placeholder={unidad === 'kg' ? 'Ej: 1.25' : 'Ej: 3'} className={input + ' text-lg font-semibold'}/>
              {tab === 'merma' && num > 0 && costo > 0 && (
                <p className="text-xs text-gray-500 mt-1">Pérdida a costo: <span className="font-medium text-red-600">{clp(Math.round(num * costo))}</span></p>
              )}
              {diferencia !== null && cantidad !== '' && (
                <p className={`text-xs mt-1 ${diferencia < 0 ? 'text-red-600' : diferencia > 0 ? 'text-green-700' : 'text-gray-500'}`}>
                  {diferencia === 0 ? 'Igual al sistema' : `Diferencia: ${diferencia > 0 ? '+' : ''}${fmt(diferencia)} ${unidad}`}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Motivo</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {(tab === 'merma' ? MOTIVOS_MERMA : ['Conteo semanal', 'Conteo mensual', 'Error de carga']).map(m => (
                  <button key={m} onClick={() => setMotivo(m)}
                    className={`px-2.5 py-1 rounded-lg text-xs border ${motivo === m ? 'border-green-500 bg-green-50 text-green-800' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                    {m}
                  </button>
                ))}
              </div>
              <input value={motivo} onChange={e => setMotivo(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') guardar() }}
                placeholder="O escribe el motivo" className={input}/>
            </div>
            {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
            {ok && <p className="text-sm text-green-800 bg-green-50 px-3 py-2 rounded-lg">✓ {ok}</p>}
            <button onClick={guardar} disabled={enviando}
              className={`w-full text-white font-medium px-4 py-2 rounded-lg text-sm disabled:opacity-50 ${tab === 'merma' ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}>
              {enviando ? 'Guardando…' : confirmar ? 'Sí, confirmar' : tab === 'merma' ? 'Registrar merma' : 'Ajustar stock'}
            </button>
          </>}

          {tab === 'historial' && (
            movs === null ? <p className="text-sm text-gray-400">Cargando…</p>
            : movs.length === 0 ? <p className="text-sm text-gray-400">Aún no hay movimientos registrados. Desde ahora cada venta, compra, merma y ajuste quedará aquí.</p>
            : (
              <table className="w-full text-xs">
                <thead className="text-gray-500 border-b border-gray-100">
                  <tr>
                    <th className="text-left py-2 font-medium">Fecha</th>
                    <th className="text-left py-2 font-medium">Movimiento</th>
                    <th className="text-left py-2 font-medium">Detalle</th>
                    <th className="text-right py-2 font-medium">Cantidad</th>
                    <th className="text-right py-2 font-medium">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {movs.map(m => {
                    const c = Number(m.cantidad)
                    const e = ETIQUETA[m.tipo] || { texto: m.tipo, clase: 'bg-gray-100 text-gray-700' }
                    return (
                      <tr key={m.id}>
                        <td className="py-2 text-gray-500 whitespace-nowrap">{fechaHora(m.created_at)}</td>
                        <td className="py-2"><span className={`px-2 py-0.5 rounded-full font-medium ${e.clase}`}>{e.texto}</span></td>
                        <td className="py-2 text-gray-600">
                          {[m.referencia, m.motivo].filter(Boolean).join(' · ')}
                          {m.usuario && <span className="text-gray-400"> · {m.usuario}</span>}
                        </td>
                        <td className={`py-2 text-right font-medium ${c < 0 ? 'text-red-600' : 'text-green-700'}`}>{c > 0 ? '+' : ''}{fmt(c)}</td>
                        <td className="py-2 text-right text-gray-500 whitespace-nowrap">{fmt(m.stock_anterior)} → <span className="text-gray-900 font-medium">{fmt(m.stock_nuevo)}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )
          )}
        </div>
      </div>
    </div>
  )
}
