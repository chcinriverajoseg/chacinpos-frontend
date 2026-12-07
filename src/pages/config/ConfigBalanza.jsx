import { useState } from 'react'
import { Scale, CheckCircle, Save } from 'lucide-react'
import api from '../../api/axios'
import { leerConfigBalanza, leerEtiqueta, codigoDePrueba } from '../../utils/balanza'

// Configuración del formato de etiquetas de la balanza + probador de códigos
export default function ConfigBalanza({ configuracion, esAdmin, onGuardado }) {
  const [cfg, setCfg]           = useState(leerConfigBalanza(configuracion))
  const [guardando, setGuardando] = useState(false)
  const [guardado, setGuardado] = useState(false)
  const [error, setError]       = useState('')
  const [prueba, setPrueba]     = useState('')

  const guardar = async () => {
    setGuardando(true); setError('')
    try {
      const { data } = await api.put('/config/balanza', cfg)
      setGuardado(true); setTimeout(() => setGuardado(false), 2500)
      onGuardado?.(data.configuracion)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar')
    } finally {
      setGuardando(false)
    }
  }

  const n = Number(cfg.digitos_plu)
  const prefijo = String(cfg.prefijos).split(/[,\s]+/).filter(Boolean)[0] || '20'
  const largoValor = 12 - prefijo.length - n
  const ejemplo = codigoDePrueba(90, cfg.contenido === 'peso' ? 750 : 7500, cfg)
  const leida = prueba ? leerEtiqueta(prueba, cfg) : null

  const sel = 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200 disabled:bg-gray-50'

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Scale size={18} className="text-green-600"/>
        <h2 className="text-sm font-semibold text-gray-900">Balanza etiquetadora</h2>
      </div>
      <p className="text-xs text-gray-500">
        Al escanear una etiqueta de la balanza en el Punto de venta, el producto se agrega con su peso.
        El <span className="font-medium">código del producto</span> en ChacinPOS debe ser el mismo número (PLU) que tiene en la balanza.
        Revisa el manual de tu balanza o pregúntale al técnico qué formato usa.
      </p>

      <div className="grid sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Prefijos</label>
          <input value={cfg.prefijos} disabled={!esAdmin} onChange={e => setCfg(c => ({ ...c, prefijos: e.target.value }))} className={sel}/>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Dígitos del código (PLU)</label>
          <select value={cfg.digitos_plu} disabled={!esAdmin} onChange={e => setCfg(c => ({ ...c, digitos_plu: Number(e.target.value) }))} className={sel}>
            {[4, 5, 6].map(d => <option key={d} value={d}>{d} dígitos</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">La etiqueta trae</label>
          <select value={cfg.contenido} disabled={!esAdmin} onChange={e => setCfg(c => ({ ...c, contenido: e.target.value }))} className={sel}>
            <option value="peso">Peso (gramos)</option>
            <option value="precio">Precio total ($)</option>
          </select>
        </div>
      </div>

      <div className="text-xs bg-gray-50 rounded-lg p-3 font-mono">
        <p className="text-gray-500 font-sans mb-1">Ejemplo: lomo (código 90), {cfg.contenido === 'peso' ? '750 g' : '$7.500'}</p>
        <span className="text-purple-700">{ejemplo.slice(0, prefijo.length)}</span>
        <span className="text-green-700">{ejemplo.slice(prefijo.length, prefijo.length + n)}</span>
        <span className="text-blue-700">{ejemplo.slice(prefijo.length + n, 12)}</span>
        <span className="text-gray-400">{ejemplo[12]}</span>
        <p className="font-sans text-gray-500 mt-1">
          <span className="text-purple-700">prefijo</span> · <span className="text-green-700">código ({n})</span> ·{' '}
          <span className="text-blue-700">{cfg.contenido === 'peso' ? 'gramos' : 'precio'} ({largoValor})</span> · <span className="text-gray-400">verificador</span>
        </p>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Probar una etiqueta (escanéala o escribe el número)</label>
        <input value={prueba} onChange={e => setPrueba(e.target.value.replace(/\D/g, '').slice(0, 13))} placeholder={ejemplo} className={sel + ' font-mono'}/>
        {prueba.length === 13 && (
          <p className={`text-xs mt-1 ${leida?.valido ? 'text-green-700' : 'text-red-600'}`}>
            {!leida ? 'No es una etiqueta de balanza con estos prefijos'
              : !leida.valido ? 'El dígito verificador no coincide: el código está mal leído o mal escrito'
              : `Código de producto ${Number(leida.plu)} · ${cfg.contenido === 'peso'
                  ? `${leida.valor.toLocaleString('es-CL')} g (${(leida.valor / 1000).toLocaleString('es-CL')} kg)`
                  : `$${leida.valor.toLocaleString('es-CL')}`}`}
          </p>
        )}
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
      {esAdmin && (
        <button onClick={guardar} disabled={guardando}
          className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2 rounded-lg text-sm disabled:opacity-40">
          {guardado ? <><CheckCircle size={16}/> Guardado</> : <><Save size={16}/> {guardando ? 'Guardando…' : 'Guardar balanza'}</>}
        </button>
      )}
    </div>
  )
}
