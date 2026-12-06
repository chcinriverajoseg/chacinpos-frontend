import { useState } from 'react'
import { X, Percent, DollarSign } from 'lucide-react'
import { clp, montoDescuento } from '../../utils/formato'

// Ventana para aplicar un descuento en % o en pesos.
// base: monto sobre el que se calcula · actual: descuento ya aplicado (o null)
export default function ModalDescuento({ titulo, base, actual, onAplicar, onClose }) {
  const [tipo, setTipo]   = useState(actual?.tipo || 'porcentaje')
  const [valor, setValor] = useState(actual?.valor ? String(actual.valor) : '')

  const num   = parseFloat(valor) || 0
  const error = num < 0 ? 'El valor no puede ser negativo'
    : tipo === 'porcentaje' && num > 100 ? 'Máximo 100%'
    : tipo === 'monto' && num > base ? `Máximo ${clp(base)}`
    : ''
  const descuento = error ? 0 : montoDescuento(base, { tipo, valor: num })
  const rapidos   = tipo === 'porcentaje' ? [5, 10, 15, 20] : [500, 1000, 2000, 5000].filter(v => v < base)

  const aplicar = () => {
    if (error) return
    onAplicar(num > 0 ? { tipo, valor: num } : null)
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-semibold text-gray-900">Descuento</h3>
            <p className="text-xs text-gray-500">{titulo} · {clp(base)}</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400"><X size={18}/></button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[['porcentaje', 'Porcentaje', Percent], ['monto', 'Pesos', DollarSign]].map(([id, label, Icon]) => (
            <button key={id} onClick={() => { setTipo(id); setValor('') }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-sm font-medium
                ${tipo === id ? 'bg-green-50 border-green-500 text-green-800' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
              <Icon size={14}/>{label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {rapidos.map(v => (
            <button key={v} onClick={() => setValor(String(v))}
              className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-gray-700 hover:border-green-400">
              {tipo === 'porcentaje' ? `${v}%` : clp(v)}
            </button>
          ))}
        </div>

        <input type="number" min="0" autoFocus value={valor}
          onChange={e => setValor(e.target.value)}
          onWheel={e => e.currentTarget.blur()}
          onKeyDown={e => { if (e.key === 'Enter') aplicar() }}
          placeholder={tipo === 'porcentaje' ? 'Ej: 10 (%)' : 'Ej: 1000 ($)'}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-green-200"/>

        {error
          ? <p className="text-sm text-red-600">{error}</p>
          : <div className="bg-gray-50 rounded-xl p-3 text-sm space-y-0.5">
              <div className="flex justify-between text-gray-500"><span>Descuento</span><span>-{clp(descuento)}</span></div>
              <div className="flex justify-between font-semibold text-gray-900"><span>Queda en</span><span className="text-green-600">{clp(base - descuento)}</span></div>
            </div>}

        <div className="flex gap-2">
          {actual && (
            <button onClick={() => onAplicar(null)}
              className="px-3 py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50">Quitar</button>
          )}
          <button onClick={onClose} className="flex-1 px-3 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancelar</button>
          <button onClick={aplicar} disabled={!!error}
            className="flex-1 px-3 py-2 text-sm text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-40">Aplicar</button>
        </div>
      </div>
    </div>
  )
}
