import { useEffect, useState } from 'react'
import { ShieldCheck, CheckCircle, Save } from 'lucide-react'
import api from '../../api/axios'

// Reglas de caja: cuánto puede descontar un cajero sin ser administrador
export default function ConfigCaja({ configuracion, esAdmin }) {
  const [pct, setPct]             = useState('10')
  const [guardando, setGuardando] = useState(false)
  const [guardado, setGuardado]   = useState(false)
  const [error, setError]         = useState('')

  useEffect(() => {
    const v = configuracion?.descuento_max_cajero
    if (v !== undefined && v !== null) setPct(String(Number(v)))
  }, [configuracion?.descuento_max_cajero])

  const guardar = async () => {
    setGuardando(true); setError('')
    try {
      await api.put('/config/caja', { descuento_max_cajero: Number(String(pct).replace(',', '.')) })
      setGuardado(true); setTimeout(() => setGuardado(false), 2500)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
      <div className="flex items-center gap-2">
        <ShieldCheck size={18} className="text-green-600"/>
        <h2 className="text-sm font-semibold text-gray-900">Reglas de caja</h2>
      </div>
      <div className="grid sm:grid-cols-2 gap-4 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Descuento máximo de un cajero (%)</label>
          <input type="number" min="0" max="100" value={pct} disabled={!esAdmin}
            onChange={e => setPct(e.target.value)} onWheel={e => e.currentTarget.blur()}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200 disabled:bg-gray-50"/>
        </div>
        {esAdmin && (
          <button onClick={guardar} disabled={guardando}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg">
            {guardado ? <><CheckCircle size={15}/> Guardado</> : <><Save size={15}/> {guardando ? 'Guardando…' : 'Guardar'}</>}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <ul className="text-xs text-gray-500 space-y-1 list-disc pl-4">
        <li>Un cajero no puede descontar más de este porcentaje en ningún producto. Con 0, no puede dar descuentos.</li>
        <li>El administrador no tiene tope.</li>
        <li>Un cajero solo puede fiar a clientes a los que el administrador les asignó un límite de crédito.</li>
      </ul>
    </div>
  )
}
