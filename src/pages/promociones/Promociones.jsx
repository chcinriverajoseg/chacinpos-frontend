import { useEffect, useState } from 'react'
import { Plus, Sparkles, X, Trash2 } from 'lucide-react'
import api from '../../api/axios'
import { getProductos } from '../../api/productos'
import { clp, leerNumero } from '../../utils/formato'
import { descuentoPromo } from '../../utils/promos'
import { usePlan } from '../../utils/plan'
import AvisoPro from '../../components/AvisoPro'

const TIPOS = [
  { id: 'nxm',      titulo: 'Lleva N, paga M', ej: 'Ej: 3x2 en bebidas', soloUnidad: true },
  { id: 'segunda',  titulo: '2ª unidad con descuento', ej: 'Ej: 2ª unidad a mitad de precio', soloUnidad: true },
  { id: 'cantidad', titulo: 'Precio por cantidad', ej: 'Ej: desde 2 kg, $8.500 el kg' },
]
const VACIO = { tipo: 'nxm', producto_id: '', n: '3', m: '2', porcentaje: '50', cantidad_min: '', precio: '', desde: '', hasta: '', nombre: '' }
const fecha = (d) => d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-CL') : ''
const unidadCant = (t) => (t === 'kilo' ? 'kg' : t === 'peso' ? 'g' : 'unidades')

export default function Promociones() {
  const { incluye } = usePlan()
  const [promos, setPromos] = useState([])
  const [productos, setProductos] = useState([])
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const cargar = () => api.get('/promociones').then(r => setPromos(r.data.promociones)).catch(() => {})
  useEffect(() => {
    if (!incluye('promociones')) return
    cargar()
    getProductos().then(r => setProductos(r.data.productos.filter(p => p.activo))).catch(() => {})
  }, [])

  const prod = productos.find(p => String(p.id) === String(form?.producto_id))
  const tipoSel = TIPOS.find(t => t.id === form?.tipo)
  const opciones = productos.filter(p => !tipoSel?.soloUnidad || p.tipo === 'unidad')

  // Ejemplo con números reales para que el dueño vea qué va a pasar
  const ejemplo = (() => {
    if (!prod || !form) return ''
    const precio = Number(prod.precio)
    if (form.tipo === 'nxm') {
      const n = Number(form.n), m = Number(form.m)
      if (!(n > m && m >= 1)) return ''
      const d = descuentoPromo({ tipo: 'nxm', n, m }, { tipo: 'unidad', precio, cantidad: n })
      return `Lleva ${n} ${prod.nombre}: paga ${clp(precio * n - d)} en vez de ${clp(precio * n)}.`
    }
    if (form.tipo === 'segunda') {
      const pct = leerNumero(form.porcentaje)
      if (!(pct > 0)) return ''
      const d = descuentoPromo({ tipo: 'segunda', porcentaje: pct }, { tipo: 'unidad', precio, cantidad: 2 })
      return `Lleva 2: paga ${clp(precio * 2 - d)} en vez de ${clp(precio * 2)}.`
    }
    const min = leerNumero(form.cantidad_min, { cantidad: true }), pp = leerNumero(form.precio)
    if (!(min > 0) || !(pp >= 0)) return ''
    return `Desde ${min.toLocaleString('es-CL')} ${unidadCant(prod.tipo)}: ${clp(pp)}${prod.tipo === 'kilo' ? '/kg' : prod.tipo === 'peso' ? '/100 g' : ' c/u'} en vez de ${clp(precio)}.`
  })()

  const guardar = async () => {
    setError(''); setEnviando(true)
    try {
      await api.post('/promociones', {
        ...form,
        n: Number(form.n), m: Number(form.m),
        porcentaje: leerNumero(form.porcentaje),
        cantidad_min: leerNumero(form.cantidad_min, { cantidad: true }),
        precio: leerNumero(form.precio),
      })
      setForm(null); cargar()
    } catch (e) { setError(e.response?.data?.error || 'No se pudo guardar') }
    finally { setEnviando(false) }
  }
  const alternar = async (p) => { await api.put(`/promociones/${p.id}`, { activa: !p.activa }).catch(() => {}); cargar() }
  const eliminar = async (p) => { if (confirm(`¿Eliminar "${p.nombre}"?`)) { await api.delete(`/promociones/${p.id}`).catch(() => {}); cargar() } }

  if (!incluye('promociones')) return <AvisoPro titulo="Promociones" texto="3x2, segunda unidad a mitad de precio o precio por cantidad. Se aplican solas al vender."/>

  const input = (k, ph, extra = {}) => (
    <input value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} placeholder={ph} {...extra}
      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"/>
  )

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h1 className="text-lg font-semibold text-gray-900 flex items-center gap-2"><Sparkles size={20} className="text-green-600"/> Promociones</h1>
          <p className="text-sm text-gray-400 mt-0.5">Se aplican solas en el punto de venta cuando el pedido cumple la condición.</p>
        </div>
        <button onClick={() => { setForm({ ...VACIO }); setError('') }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 whitespace-nowrap">
          <Plus size={16}/> Nueva
        </button>
      </div>

      {promos.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-xl p-10 text-center text-sm text-gray-400">Aún no tienes promociones.</div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {promos.map(p => (
            <div key={p.id} className={`bg-white border rounded-xl p-4 ${p.vigente ? 'border-green-200' : 'border-gray-100 opacity-70'}`}>
              <div className="flex items-start gap-3">
                <span className="text-2xl">{p.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900">{p.nombre}</p>
                  <p className="text-xs text-gray-500">{p.producto} · <span className="font-medium text-purple-700">{p.texto}</span></p>
                  <p className="text-xs text-gray-400 mt-1">
                    {p.desde || p.hasta ? `${p.desde ? `Desde ${fecha(p.desde)}` : ''}${p.desde && p.hasta ? ' · ' : ''}${p.hasta ? `hasta ${fecha(p.hasta)}` : ''}` : 'Sin fecha de término'}
                  </p>
                </div>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${p.vigente ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                  {p.vigente ? 'Vigente' : p.activa ? 'Fuera de fecha' : 'Pausada'}
                </span>
              </div>
              <div className="flex justify-end gap-3 mt-3 text-xs">
                <button onClick={() => alternar(p)} className="text-gray-600 hover:underline">{p.activa ? 'Pausar' : 'Activar'}</button>
                <button onClick={() => eliminar(p)} className="text-red-600 hover:underline flex items-center gap-1"><Trash2 size={12}/> Eliminar</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {form && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white sm:rounded-2xl rounded-t-2xl shadow-xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900">Nueva promoción</h3>
              <button onClick={() => setForm(null)} className="text-gray-400"><X size={18}/></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {TIPOS.map(t => (
                <button key={t.id} onClick={() => setForm(f => ({ ...f, tipo: t.id, producto_id: t.soloUnidad && prod && prod.tipo !== 'unidad' ? '' : f.producto_id }))}
                  className={`text-left p-2.5 rounded-xl border text-xs ${form.tipo === t.id ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                  <p className="font-semibold text-gray-900">{t.titulo}</p>
                  <p className="text-gray-500 mt-0.5">{t.ej}</p>
                </button>
              ))}
            </div>
            <select value={form.producto_id} onChange={e => setForm(f => ({ ...f, producto_id: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white">
              <option value="">Elige el producto{tipoSel?.soloUnidad ? ' (por unidad)' : ''}</option>
              {opciones.map(p => <option key={p.id} value={p.id}>{p.nombre} · {clp(p.precio)}</option>)}
            </select>
            {form.tipo === 'nxm' && (
              <div className="flex items-center gap-2 text-sm">Lleva <div className="w-16">{input('n', '3', { inputMode: 'numeric' })}</div> paga <div className="w-16">{input('m', '2', { inputMode: 'numeric' })}</div></div>
            )}
            {form.tipo === 'segunda' && (
              <div className="flex items-center gap-2 text-sm">La 2ª unidad con <div className="w-20">{input('porcentaje', '50', { inputMode: 'decimal' })}</div> % de descuento</div>
            )}
            {form.tipo === 'cantidad' && (
              <div className="grid grid-cols-2 gap-2 text-sm">
                <label>Desde ({prod ? unidadCant(prod.tipo) : 'cantidad'}){input('cantidad_min', prod?.tipo === 'peso' ? '500' : '2', { inputMode: 'decimal' })}</label>
                <label>Precio promo{prod?.tipo === 'kilo' ? ' por kg' : prod?.tipo === 'peso' ? ' por 100 g' : ' c/u'}{input('precio', '8500', { inputMode: 'numeric' })}</label>
              </div>
            )}
            {ejemplo && <p className="text-sm bg-purple-50 text-purple-800 rounded-lg p-2.5">{ejemplo}</p>}
            <div className="grid grid-cols-2 gap-2 text-sm">
              <label className="text-gray-600">Desde (opcional){input('desde', '', { type: 'date' })}</label>
              <label className="text-gray-600">Hasta (opcional){input('hasta', '', { type: 'date' })}</label>
            </div>
            {input('nombre', 'Nombre (opcional): se arma solo')}
            {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-2.5">{error}</p>}
            <button onClick={guardar} disabled={enviando}
              className="w-full py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-60">
              {enviando ? 'Guardando…' : 'Guardar promoción'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
