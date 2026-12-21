import { useEffect, useMemo, useState } from 'react'
import { Plus, ListOrdered, Search, Percent, Save, Trash2, Users } from 'lucide-react'
import api from '../../api/axios'
import { clp, leerNumero } from '../../utils/formato'
import { usePlan } from '../../utils/plan'
import AvisoPro from '../../components/AvisoPro'

const unidad = (t) => (t === 'kilo' ? '/kg' : t === 'peso' ? '/100 g' : '')

export default function Listas() {
  const { incluye } = usePlan()
  const [listas, setListas] = useState([])
  const [sel, setSel] = useState(null)           // lista elegida
  const [productos, setProductos] = useState([])
  const [cambios, setCambios] = useState({})     // { producto_id: texto }
  const [busqueda, setBusqueda] = useState('')
  const [nueva, setNueva] = useState('')
  const [pct, setPct] = useState('')
  const [aviso, setAviso] = useState(null)
  const [cargando, setCargando] = useState(false)

  const mostrar = (tipo, texto) => { setAviso({ tipo, texto }); setTimeout(() => setAviso(null), 3500) }
  const cargarListas = () => api.get('/listas').then(r => setListas(r.data.listas)).catch(() => {})
  useEffect(() => { if (incluye('listas')) cargarListas() }, [])

  const abrir = async (l) => {
    setSel(l); setCambios({}); setCargando(true)
    try { setProductos((await api.get(`/listas/${l.id}/precios`)).data.productos) }
    catch { mostrar('error', 'No se pudieron cargar los precios') }
    finally { setCargando(false) }
  }

  const crear = async () => {
    if (!nueva.trim()) return
    try {
      const { data } = await api.post('/listas', { nombre: nueva.trim() })
      setNueva(''); await cargarListas(); abrir({ ...data.lista, productos: 0, clientes: 0 })
    } catch (e) { mostrar('error', e.response?.data?.error || 'No se pudo crear') }
  }

  const guardar = async () => {
    const precios = Object.entries(cambios).map(([id, t]) => ({ producto_id: Number(id), precio: String(t).trim() === '' ? null : leerNumero(t) }))
    if (precios.some(p => p.precio !== null && !(p.precio >= 0))) return mostrar('error', 'Hay un precio que no es válido')
    try {
      await api.put(`/listas/${sel.id}/precios`, { precios })
      mostrar('ok', 'Precios guardados'); abrir(sel); cargarListas()
    } catch (e) { mostrar('error', e.response?.data?.error || 'No se pudo guardar') }
  }

  const aplicarPct = async () => {
    const n = leerNumero(pct)
    if (!(n >= 0 && n <= 90)) return mostrar('error', 'Escribe un porcentaje entre 0 y 90')
    if (!confirm(`Todos los productos quedarán ${n}% más baratos que su precio normal en "${sel.nombre}". ¿Seguir?`)) return
    try {
      await api.put(`/listas/${sel.id}/precios`, { porcentaje: n })
      setPct(''); mostrar('ok', `Precios con ${n}% de descuento aplicados`); abrir(sel); cargarListas()
    } catch (e) { mostrar('error', e.response?.data?.error || 'No se pudo aplicar') }
  }

  const cambiarActiva = async () => {
    try {
      const { data } = await api.put(`/listas/${sel.id}`, { nombre: sel.nombre, activa: !sel.activa })
      setSel({ ...sel, ...data.lista }); cargarListas()
    } catch (e) { mostrar('error', e.response?.data?.error || 'No se pudo cambiar') }
  }

  const eliminar = async () => {
    if (!confirm(`¿Eliminar la lista "${sel.nombre}"? Los clientes que la usan vuelven al precio normal.`)) return
    try { await api.delete(`/listas/${sel.id}`); setSel(null); cargarListas() }
    catch (e) { mostrar('error', e.response?.data?.error || 'No se pudo eliminar') }
  }

  const visibles = useMemo(() => productos.filter(p => p.nombre.toLowerCase().includes(busqueda.toLowerCase())), [productos, busqueda])
  const hayCambios = Object.keys(cambios).length > 0

  if (!incluye('listas')) return <AvisoPro titulo="Listas de precios" texto="Ten precios distintos para mayoristas, clientes frecuentes o restaurantes, y elígelos al vender."/>

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-gray-900 flex items-center gap-2"><ListOrdered size={20} className="text-green-600"/> Listas de precios</h1>
        <p className="text-sm text-gray-400 mt-0.5">Precios especiales (mayorista, restaurantes…). En el punto de venta eliges la lista antes de cobrar.</p>
      </div>
      {aviso && <p className={`mb-4 text-sm rounded-lg p-3 ${aviso.tipo === 'ok' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>{aviso.texto}</p>}

      <div className="grid lg:grid-cols-[280px_1fr] gap-5">
        <div className="space-y-3">
          <div className="flex gap-2">
            <input value={nueva} onChange={e => setNueva(e.target.value)} onKeyDown={e => e.key === 'Enter' && crear()} placeholder="Nueva lista: Mayorista"
              className="flex-1 min-w-0 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"/>
            <button onClick={crear} className="px-3 rounded-lg bg-green-600 text-white hover:bg-green-700"><Plus size={16}/></button>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl divide-y divide-gray-50">
            {listas.length === 0 && <p className="p-4 text-sm text-gray-400">Aún no tienes listas.</p>}
            {listas.map(l => (
              <button key={l.id} onClick={() => abrir(l)}
                className={`w-full text-left px-4 py-3 hover:bg-gray-50 ${sel?.id === l.id ? 'bg-green-50' : ''}`}>
                <p className="text-sm font-medium text-gray-900 flex items-center gap-2">{l.nombre}
                  {!l.activa && <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">Inactiva</span>}</p>
                <p className="text-xs text-gray-400 flex items-center gap-2">{l.productos} productos · <Users size={11}/> {l.clientes} clientes</p>
              </button>
            ))}
          </div>
        </div>

        {!sel ? (
          <div className="bg-white border border-gray-100 rounded-xl p-8 text-center text-sm text-gray-400">Elige o crea una lista para editar sus precios.</div>
        ) : (
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex flex-wrap items-center gap-3">
              <p className="font-semibold text-gray-900 flex-1">{sel.nombre}</p>
              <button onClick={cambiarActiva} className="text-xs text-gray-600 border border-gray-200 rounded-lg px-2.5 py-1.5 hover:bg-gray-50">{sel.activa ? 'Desactivar' : 'Activar'}</button>
              <button onClick={eliminar} className="text-xs text-red-600 border border-red-100 rounded-lg px-2.5 py-1.5 hover:bg-red-50 flex items-center gap-1"><Trash2 size={12}/> Eliminar</button>
            </div>
            <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                <input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar producto"
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm"/>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <input value={pct} onChange={e => setPct(e.target.value)} inputMode="decimal" placeholder="10"
                    className="w-20 pr-6 pl-3 py-2 border border-gray-200 rounded-lg text-sm text-right"/>
                  <Percent size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400"/>
                </div>
                <button onClick={aplicarPct} className="text-sm whitespace-nowrap border border-gray-200 rounded-lg px-3 py-2 hover:bg-gray-50">Menos a todos</button>
              </div>
            </div>
            {cargando ? <div className="py-10 flex justify-center"><div className="w-6 h-6 border-4 border-green-600 border-t-transparent rounded-full animate-spin"/></div> : (
              <div className="divide-y divide-gray-50 max-h-[55vh] overflow-y-auto">
                {visibles.map(p => {
                  const texto = cambios[p.id] ?? (p.precio_lista ?? '')
                  const val = String(texto).trim() === '' ? null : leerNumero(texto)
                  const dif = val !== null && val >= 0 ? Math.round((1 - val / p.precio) * 100) : null
                  return (
                    <div key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                      <span className="text-xl">{p.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900 truncate">{p.nombre}</p>
                        <p className="text-xs text-gray-400">Normal {clp(p.precio)}{unidad(p.tipo)}{Number(p.costo) > 0 ? ` · costo ${clp(p.costo)}` : ''}</p>
                      </div>
                      {dif !== null && dif !== 0 && <span className={`text-xs ${dif > 0 ? 'text-green-700' : 'text-amber-700'}`}>{dif > 0 ? `-${dif}%` : `+${-dif}%`}</span>}
                      {val !== null && Number(p.costo) > 0 && val < Number(p.costo) && <span className="text-[10px] text-red-600">bajo costo</span>}
                      <input value={texto} inputMode="numeric" placeholder="Normal"
                        onChange={e => setCambios(c => ({ ...c, [p.id]: e.target.value }))}
                        className={`w-24 text-right px-2 py-1.5 border rounded-lg text-sm ${cambios[p.id] !== undefined ? 'border-green-400 bg-green-50' : 'border-gray-200'}`}/>
                    </div>
                  )
                })}
              </div>
            )}
            <div className="p-4 border-t border-gray-100 flex items-center justify-between gap-3">
              <p className="text-xs text-gray-400">Vacío = usa el precio normal.</p>
              <button onClick={guardar} disabled={!hayCambios}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-40">
                <Save size={15}/> Guardar cambios
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
