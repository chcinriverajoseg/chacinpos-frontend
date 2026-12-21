import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Search, Printer, ShoppingCart, Ban, Plus } from 'lucide-react'
import api from '../../api/axios'
import { getProductos } from '../../api/productos'
import { clp, fechaHora } from '../../utils/formato'
import { imprimirCotizacion } from '../../utils/cotizacion'
import { useStore } from '../../store/useStore'
import { usePlan } from '../../utils/plan'
import AvisoPro from '../../components/AvisoPro'

const FILTROS = [
  { id: 'abierta', label: 'Abiertas' },
  { id: 'vencida', label: 'Vencidas' },
  { id: 'convertida', label: 'Vendidas' },
  { id: 'anulada', label: 'Anuladas' },
  { id: '', label: 'Todas' },
]
const ESTADO = {
  abierta:    { t: 'Abierta',  c: 'bg-blue-50 text-blue-700' },
  vencida:    { t: 'Vencida',  c: 'bg-amber-50 text-amber-700' },
  convertida: { t: 'Vendida',  c: 'bg-green-50 text-green-700' },
  anulada:    { t: 'Anulada',  c: 'bg-gray-100 text-gray-500' },
}
const fecha = (d) => new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-CL')

export default function Cotizaciones() {
  const { incluye } = usePlan()
  const navigate = useNavigate()
  const { negocio, cargarPedido, carro } = useStore()
  const [lista, setLista] = useState([])
  const [estado, setEstado] = useState('abierta')
  const [texto, setTexto] = useState('')
  const [q, setQ] = useState('')
  const [cargando, setCargando] = useState(true)
  const [aviso, setAviso] = useState('')

  useEffect(() => { const t = setTimeout(() => setQ(texto.trim()), 350); return () => clearTimeout(t) }, [texto])
  const cargar = () => {
    setCargando(true)
    const p = new URLSearchParams()
    if (estado) p.set('estado', estado)
    if (q) p.set('q', q)
    api.get(`/cotizaciones?${p}`).then(r => setLista(r.data.cotizaciones)).catch(() => {}).finally(() => setCargando(false))
  }
  useEffect(() => { if (incluye('cotizaciones')) cargar() }, [estado, q])

  const detalle = async (c) => (await api.get(`/cotizaciones/${c.id}`)).data.cotizacion

  const imprimir = async (c) => {
    try { imprimirCotizacion({ negocio, cot: await detalle(c) }) }
    catch { setAviso('No se pudo abrir la cotización') }
  }

  // Lleva la cotización al punto de venta para cobrarla
  const cobrar = async (c) => {
    if (carro.length > 0 && !confirm('El pedido actual del punto de venta se reemplazará por esta cotización. ¿Seguir?')) return
    if (c.estado === 'vencida' && !confirm('Esta cotización ya venció. Se cobrará con los precios de hoy. ¿Seguir?')) return
    try {
      const [cot, prods, listas] = await Promise.all([
        detalle(c), getProductos(), api.get('/listas/pos').catch(() => ({ data: { listas: [] } })),
      ])
      const porId = new Map(prods.data.productos.map(p => [String(p.id), p]))
      const faltan = cot.items.filter(it => !porId.get(String(it.id))?.activo)
      if (faltan.length) return setAviso(`Ya no están disponibles: ${faltan.map(f => f.nombre).join(', ')}`)
      cargarPedido({
        items: cot.items.map(it => ({ ...porId.get(String(it.id)), cantidad: Number(it.cantidad), descuento: it.descuento_manual || null })),
        lista: listas.data.listas.find(l => l.id === cot.lista_precio_id) || null,
        descuentoTotal: cot.descuento_total || null,
        cotizacionId: cot.id,
      })
      navigate('/pos')
    } catch { setAviso('No se pudo cargar la cotización') }
  }

  const anular = async (c) => {
    if (!confirm(`¿Anular la cotización N°${c.numero}?`)) return
    try { await api.post(`/cotizaciones/${c.id}/anular`); cargar() }
    catch (e) { setAviso(e.response?.data?.error || 'No se pudo anular') }
  }

  if (!incluye('cotizaciones')) return <AvisoPro titulo="Cotizaciones" texto="Envía presupuestos en PDF a tus clientes y conviértelos en venta con un clic."/>

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h1 className="text-lg font-semibold text-gray-900 flex items-center gap-2"><FileText size={20} className="text-green-600"/> Cotizaciones</h1>
          <p className="text-sm text-gray-400 mt-0.5">Arma el pedido en el punto de venta y toca "Guardar como cotización".</p>
        </div>
        <button onClick={() => navigate('/pos')} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 whitespace-nowrap">
          <Plus size={16}/> Nueva
        </button>
      </div>
      {aviso && <p className="mb-4 text-sm bg-red-50 text-red-700 rounded-lg p-3">{aviso}</p>}

      <div className="bg-white border border-gray-100 rounded-xl p-3 mb-4 flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg overflow-x-auto">
          {FILTROS.map(f => (
            <button key={f.id} onClick={() => setEstado(f.id)}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap ${estado === f.id ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>{f.label}</button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input value={texto} onChange={e => setTexto(e.target.value)} placeholder="N°, cliente o RUT"
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm"/>
        </div>
      </div>

      {cargando ? <div className="py-12 flex justify-center"><div className="w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full animate-spin"/></div>
        : lista.length === 0 ? <div className="bg-white border border-gray-100 rounded-xl p-10 text-center text-sm text-gray-400">No hay cotizaciones aquí.</div>
        : (
        <div className="bg-white border border-gray-100 rounded-xl divide-y divide-gray-50">
          {lista.map(c => {
            const e = ESTADO[c.estado] || ESTADO.abierta
            return (
              <div key={c.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
                    N°{c.numero} · {c.cliente_nombre || 'Sin cliente'}
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${e.c}`}>{e.t}</span>
                  </p>
                  <p className="text-xs text-gray-400">
                    {fechaHora(c.created_at)} · {c.productos} productos · vence {fecha(c.vence)}{c.folio_venta ? ` · venta #${c.folio_venta}` : ''}
                  </p>
                </div>
                <p className="text-sm font-semibold text-gray-900">{clp(c.total)}</p>
                <div className="flex items-center gap-3 text-xs">
                  <button onClick={() => imprimir(c)} className="flex items-center gap-1 text-gray-600 hover:underline"><Printer size={12}/> PDF</button>
                  {['abierta', 'vencida'].includes(c.estado) && <>
                    <button onClick={() => cobrar(c)} className="flex items-center gap-1 text-green-700 font-medium hover:underline"><ShoppingCart size={12}/> Cobrar</button>
                    <button onClick={() => anular(c)} className="flex items-center gap-1 text-red-600 hover:underline"><Ban size={12}/> Anular</button>
                  </>}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
