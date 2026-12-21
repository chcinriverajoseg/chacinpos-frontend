import { useEffect, useState } from 'react'
import { Truck, Plus, MapPin, Phone, Calendar } from 'lucide-react'
import api from '../../api/axios'
import { clp, fechaHora } from '../../utils/formato'
import { usePlan } from '../../utils/plan'
import AvisoPro from '../../components/AvisoPro'
import ModalDespacho from './ModalDespacho'

const FILTROS = [
  { id: 'activos', label: 'Por entregar' },
  { id: 'entregado', label: 'Entregados' },
  { id: 'cancelado', label: 'Cancelados' },
  { id: 'todos', label: 'Todos' },
]
const ESTADO = {
  pendiente: { t: 'Pendiente', c: 'bg-amber-50 text-amber-700' },
  en_camino: { t: 'En camino', c: 'bg-blue-50 text-blue-700' },
  entregado: { t: 'Entregado', c: 'bg-green-50 text-green-700' },
  cancelado: { t: 'Cancelado', c: 'bg-gray-100 text-gray-500' },
}
const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' })
const fecha = (d) => new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' })

export default function Despachos() {
  const { incluye } = usePlan()
  const [lista, setLista] = useState([])
  const [filtro, setFiltro] = useState('activos')
  const [nuevo, setNuevo] = useState(false)
  const [aviso, setAviso] = useState(null)
  const [cargando, setCargando] = useState(true)

  const mostrar = (tipo, texto) => { setAviso({ tipo, texto }); setTimeout(() => setAviso(null), 4000) }
  const cargar = () => {
    setCargando(true)
    api.get(`/despachos?estado=${filtro}`).then(r => setLista(r.data.despachos)).catch(() => {}).finally(() => setCargando(false))
  }
  useEffect(() => { if (incluye('despachos')) cargar() }, [filtro])

  const cambiar = async (d, estado) => {
    if (estado === 'cancelado' && !confirm(`¿Cancelar el despacho N°${d.numero}?`)) return
    try { await api.put(`/despachos/${d.id}/estado`, { estado }); cargar() }
    catch (e) { mostrar('error', e.response?.data?.error || 'No se pudo cambiar el estado') }
  }

  if (!incluye('despachos')) return <AvisoPro titulo="Despachos" texto="Registra entregas a domicilio con dirección, fecha y estado, y genera la guía de despacho."/>

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h1 className="text-lg font-semibold text-gray-900 flex items-center gap-2"><Truck size={20} className="text-green-600"/> Despachos</h1>
          <p className="text-sm text-gray-400 mt-0.5">Entregas a domicilio de tus ventas.</p>
        </div>
        <button onClick={() => setNuevo(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 whitespace-nowrap">
          <Plus size={16}/> Nuevo
        </button>
      </div>
      {aviso && <p className={`mb-4 text-sm rounded-lg p-3 ${aviso.tipo === 'ok' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>{aviso.texto}</p>}

      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg overflow-x-auto mb-4 w-fit max-w-full">
        {FILTROS.map(f => (
          <button key={f.id} onClick={() => setFiltro(f.id)}
            className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap ${filtro === f.id ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>{f.label}</button>
        ))}
      </div>

      {cargando ? <div className="py-12 flex justify-center"><div className="w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full animate-spin"/></div>
        : lista.length === 0 ? <div className="bg-white border border-gray-100 rounded-xl p-10 text-center text-sm text-gray-400">No hay despachos aquí.</div>
        : (
        <div className="grid md:grid-cols-2 gap-3">
          {lista.map(d => {
            const e = ESTADO[d.estado]
            const atrasado = ['pendiente', 'en_camino'].includes(d.estado) && d.fecha_programada && String(d.fecha_programada).slice(0, 10) < hoy()
            const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([d.direccion, d.comuna, 'Chile'].filter(Boolean).join(', '))}`
            return (
              <div key={d.id} className="bg-white border border-gray-100 rounded-xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Despacho N°{d.numero} <span className="font-normal text-gray-400">· venta #{d.folio} · {clp(d.total)}</span></p>
                    <p className="text-xs text-gray-400">{fechaHora(d.created_at)}{d.guia ? ` · guía N°${d.guia}` : ''}</p>
                  </div>
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap ${e.c}`}>{e.t}</span>
                </div>
                <div className="mt-3 space-y-1.5 text-sm text-gray-700">
                  <a href={mapa} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 hover:text-green-700">
                    <MapPin size={15} className="text-gray-400 mt-0.5 flex-shrink-0"/>{d.direccion}{d.comuna ? `, ${d.comuna}` : ''}
                  </a>
                  {(d.contacto || d.telefono) && (
                    <p className="flex items-center gap-2"><Phone size={14} className="text-gray-400"/>{d.contacto}{d.contacto && d.telefono ? ' · ' : ''}
                      {d.telefono && <a href={`tel:${d.telefono}`} className="text-green-700">{d.telefono}</a>}</p>
                  )}
                  {d.fecha_programada && (
                    <p className={`flex items-center gap-2 ${atrasado ? 'text-red-600 font-medium' : ''}`}><Calendar size={14} className="text-gray-400"/>
                      {fecha(d.fecha_programada)}{atrasado ? ' · atrasado' : ''}</p>
                  )}
                  {d.notas && <p className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2">{d.notas}</p>}
                  {d.entregado_at && <p className="text-xs text-green-700">Entregado {fechaHora(d.entregado_at)}</p>}
                </div>
                {['pendiente', 'en_camino'].includes(d.estado) && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {d.estado === 'pendiente' && <button onClick={() => cambiar(d, 'en_camino')} className="text-xs px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 hover:bg-blue-50">En camino</button>}
                    <button onClick={() => cambiar(d, 'entregado')} className="text-xs px-3 py-1.5 rounded-lg bg-green-600 text-white hover:bg-green-700">Entregado</button>
                    <button onClick={() => cambiar(d, 'cancelado')} className="text-xs px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 ml-auto">Cancelar</button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {nuevo && <ModalDespacho onClose={() => setNuevo(false)} onCreado={(msg) => { setNuevo(false); mostrar('ok', msg); setFiltro('activos'); cargar() }}/>}
    </div>
  )
}
