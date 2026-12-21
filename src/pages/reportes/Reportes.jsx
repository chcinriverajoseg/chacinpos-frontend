import { useState, useEffect, useRef } from 'react'
import { BarChart2, TrendingUp, TrendingDown, FileText, RefreshCw, Sparkles, Ban, X, Printer, Download, Calendar, Users, RotateCcw, Truck, Gift } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { getConfiguracion } from '../../api/config'
import { imprimirTicket, imprimirTicketCambio } from '../../utils/ticket'
import { exportarReporteExcel } from '../../utils/excel'
import api from '../../api/axios'
import { clp, fechaHora } from '../../utils/formato'
import { usePlan, avisoPro } from '../../utils/plan'
import ModalDevolucion from './ModalDevolucion'
import ModalDespacho from '../despachos/ModalDespacho'

const NOMBRE_MEDIO = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transf.', fiado: 'Fiado' }
const MEDIO_VENTA  = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia', mixto: 'Mixto', fiado: 'Fiado' }
const INTERVALO_MS = 30000   // actualización automática cada 30 segundos (solo si el rango incluye hoy)
const MAX_FILAS    = 300     // filas del historial en pantalla (el Excel lleva todas)

const horaCorta = (d) => d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

// Fechas en hora de Chile, formato YYYY-MM-DD
const fechaChile = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(d)
const sumarDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }
const fechaLarga = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' })
const diaCorto = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('es-CL', { day: '2-digit', month: 'short' })

const PRESETS = [
  { id: 'hoy',    label: 'Hoy' },
  { id: 'ayer',   label: 'Ayer' },
  { id: '7d',     label: 'Últimos 7 días' },
  { id: 'mes',    label: 'Este mes' },
  { id: 'mesant', label: 'Mes anterior' },
]
const rangoPreset = (id) => {
  const hoy = fechaChile()
  if (id === 'ayer')   { const a = sumarDias(hoy, -1); return { desde: a, hasta: a } }
  if (id === '7d')     return { desde: sumarDias(hoy, -6), hasta: hoy }
  if (id === 'mes')    return { desde: hoy.slice(0, 8) + '01', hasta: hoy }
  if (id === 'mesant') {
    const fin = sumarDias(hoy.slice(0, 8) + '01', -1)
    return { desde: fin.slice(0, 8) + '01', hasta: fin }
  }
  return { desde: hoy, hasta: hoy }
}

// "Foto" de los números para comparar con la próxima actualización
const foto = (resumen, porMedio, ventas) => ({
  total: parseFloat(resumen?.total || 0),
  efectivo: Number(porMedio?.efectivo || 0),
  tarjeta: Number(porMedio?.tarjeta || 0),
  transferencia: Number(porMedio?.transferencia || 0),
  ids: new Set(ventas.map(v => v.id)),
})

export default function Reportes() {
  const { incluye } = usePlan()
  const conExcel = incluye('excel')
  const [preset, setPreset]             = useState('hoy')
  const [rango, setRango]               = useState(rangoPreset('hoy'))
  const [reporte, setReporte]           = useState(null)
  const [ventas, setVentas]             = useState([])
  const [recortado, setRecortado]       = useState(false)
  const [cargando, setCargando]         = useState(true)    // primera carga
  const [actualizando, setActualizando] = useState(false)   // recargas posteriores
  const [exportando, setExportando]     = useState(false)
  const [ultimaAct, setUltimaAct]       = useState(null)
  const [cambios, setCambios]           = useState(null)    // qué cambió desde la actualización anterior
  const [aviso, setAviso]               = useState('')
  const [anulando, setAnulando]         = useState(null)    // venta que se está por anular
  const [devolviendo, setDevolviendo]   = useState(null)    // venta de la que se registra una devolución
  const [despachando, setDespachando]   = useState(null)    // venta a la que se le agrega un despacho
  const [motivo, setMotivo]             = useState('')
  const [errorAnular, setErrorAnular]   = useState('')
  const [enviando, setEnviando]         = useState(false)
  const anterior     = useRef(null)
  const ultimaActRef = useRef(null)
  const ocupado      = useRef(false)
  const rangoRef     = useRef(rango)

  const incluyeHoy = rango.hasta >= fechaChile()
  const unSoloDia  = rango.desde === rango.hasta

  const mostrarAviso = (texto, ms = 3000) => {
    setAviso(texto)
    setTimeout(() => setAviso(''), ms)
  }

  const cargarDatos = async ({ manual = false } = {}) => {
    if (ocupado.current) return
    ocupado.current = true
    setActualizando(true)
    const r = rangoRef.current
    try {
      const [reporteRes, ventasRes] = await Promise.all([
        api.get('/ventas/reporte', { params: r }),
        api.get('/ventas', { params: r }),
      ])
      if (rangoRef.current !== r) return     // cambiaron el rango mientras cargaba
      const nReporte = reporteRes.data
      const nVentas  = ventasRes.data.ventas || []

      // Comparar con la actualización anterior (mismo rango)
      const nueva = foto(nReporte.resumen, nReporte.por_medio, nVentas)
      const prev  = anterior.current
      if (prev) {
        const nuevas = nVentas.filter(v => !prev.ids.has(v.id))
        if (nuevas.length > 0) {
          setCambios({
            nuevasIds: new Set(nuevas.map(v => v.id)),
            cantidad: nuevas.length,
            total: nueva.total - prev.total,
            efectivo: nueva.efectivo - prev.efectivo,
            tarjeta: nueva.tarjeta - prev.tarjeta,
            transferencia: nueva.transferencia - prev.transferencia,
            desde: ultimaActRef.current,
          })
        } else if (manual) {
          mostrarAviso('Sin ventas nuevas')
        }
      }
      anterior.current = nueva

      setReporte(nReporte)
      setVentas(nVentas)
      setRecortado(Boolean(ventasRes.data.recortado))
      const ahora = new Date()
      setUltimaAct(ahora)
      ultimaActRef.current = ahora
    } catch (err) {
      console.error('Error cargando reportes:', err)
      mostrarAviso(err.response?.data?.error || 'No se pudo actualizar. Revisa tu conexión.', 4000)
    } finally {
      setCargando(false)
      setActualizando(false)
      ocupado.current = false
    }
  }

  const cambiarRango = (nuevo, id = 'custom') => {
    if (!nuevo.desde || !nuevo.hasta) return
    const r = nuevo.desde > nuevo.hasta ? { desde: nuevo.hasta, hasta: nuevo.desde } : nuevo
    setPreset(id)
    setRango(r)
  }

  // Al cambiar el rango: recargar y reiniciar la comparación de "ventas nuevas"
  useEffect(() => {
    rangoRef.current = rango
    anterior.current = null
    setCambios(null)
    ocupado.current = false
    cargarDatos()
    if (!incluyeHoy) return
    const id = setInterval(() => cargarDatos(), INTERVALO_MS)
    return () => clearInterval(id)
  }, [rango])

  const exportar = async () => {
    setExportando(true)
    try {
      const cfg = await getConfiguracion().catch(() => ({ data: {} }))
      await exportarReporteExcel({
        negocio: cfg.data?.configuracion?.nombre_negocio || 'ChacinPOS',
        reporte, ventas,
      })
      if (recortado) mostrarAviso('El Excel incluye las primeras 5.000 ventas. Elige un rango más corto para ver todas.', 6000)
    } catch (err) {
      console.error('Error exportando:', err)
      mostrarAviso('No se pudo generar el Excel', 4000)
    } finally {
      setExportando(false)
    }
  }

  // Ticket de cambio: lo comprado sin precios (para regalos)
  const ticketCambio = async (v) => {
    try {
      const [ventaRes, cfgRes] = await Promise.all([api.get(`/ventas/${v.id}`), getConfiguracion().catch(() => ({ data: {} }))])
      const c = cfgRes.data?.configuracion || {}
      // Solo lo que no se ha devuelto
      const items = (ventaRes.data.items || [])
        .map(i => ({ ...i, cantidad: Number(i.cantidad) - Number(i.devuelto || 0) }))
        .filter(i => i.cantidad > 0.0005)
      imprimirTicketCambio({ negocio: { nombre: c.nombre_negocio, direccion: c.direccion, telefono: c.telefono }, venta: ventaRes.data.venta, items })
    } catch (err) {
      mostrarAviso(err.response?.data?.error || 'No se pudo cargar la venta', 4000)
    }
  }

  // Reimprimir el ticket de una venta (sale marcado como COPIA)
  const reimprimir = async (v) => {
    try {
      const [ventaRes, cfgRes] = await Promise.all([
        api.get(`/ventas/${v.id}`),
        getConfiguracion().catch(() => ({ data: {} })),
      ])
      const c = cfgRes.data?.configuracion || {}
      imprimirTicket({
        negocio: {
          nombre: c.nombre_negocio, rut: c.rut, giro: c.giro, direccion: c.direccion,
          telefono: c.telefono, mensaje: c.mensaje_boleta,
        },
        venta: { ...ventaRes.data.venta, cajero: v.cajero },
        items: ventaRes.data.items || [],
        pagos: ventaRes.data.pagos || [],
        copia: true,
      })
    } catch (err) {
      mostrarAviso(err.response?.data?.error || 'No se pudo cargar la venta para imprimir', 4000)
    }
  }

  const abrirAnular = (venta) => {
    setAnulando(venta)
    setMotivo('')
    setErrorAnular('')
  }

  const confirmarAnular = async () => {
    if (motivo.trim().length < 3) { setErrorAnular('Escribe el motivo de la anulación'); return }
    setEnviando(true)
    setErrorAnular('')
    try {
      const { data } = await api.post(`/ventas/${anulando.id}/anular`, { motivo: motivo.trim() })
      setAnulando(null)
      mostrarAviso(data.mensaje || 'Venta anulada', 5000)
      anterior.current = null          // la próxima carga no debe mostrarse como "venta nueva"
      setCambios(null)
      await cargarDatos()
    } catch (err) {
      setErrorAnular(err.response?.data?.error || 'No se pudo anular la venta')
    } finally {
      setEnviando(false)
    }
  }

  if (cargando) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full animate-spin"/>
    </div>
  )

  const resumen       = reporte?.resumen
  const porMedio      = reporte?.por_medio || null
  const topProductos  = (reporte?.top_productos || []).slice(0, 10)
  const porDia        = reporte?.por_dia || []
  const porCajero     = reporte?.por_cajero || []
  const mermas        = reporte?.mermas || []
  const totalMermas   = mermas.reduce((s, m) => s + Number(m.costo || 0), 0)
  // Plan Básico: sin fiado ni mermas. Si el período trae datos antiguos (de cuando era Pro), se siguen mostrando
  const mostrarFiado  = incluye('fiado')  || Number(porMedio?.fiado) > 0 || Number(reporte?.abonos?.total) > 0
  const mostrarMermas = incluye('mermas') || mermas.length > 0
  const totalVentas   = parseFloat(resumen?.total || 0)
  const totalNeto     = parseFloat(resumen?.neto || 0)
  const totalIva      = parseFloat(resumen?.iva || 0)
  const transacciones = parseInt(resumen?.transacciones || 0)
  const descuentos    = parseFloat(resumen?.descuentos || 0)
  const promedio      = transacciones ? totalVentas / transacciones : 0
  const anuladas      = reporte?.anuladas || { cantidad: 0, total: 0 }
  const devoluciones  = reporte?.devoluciones || { cantidad: 0, total: 0 }
  // Las devoluciones del período se restan: así los totales muestran lo que de verdad quedó
  const devTotal      = Number(devoluciones.total || 0)
  const devMedio      = devoluciones.por_medio || {}
  const devIva        = Math.round(devTotal * 19 / 119)
  const ventasNetas   = totalVentas - devTotal
  const titulo = unSoloDia
    ? (rango.desde === fechaChile() ? 'Reportes de hoy' : `Reportes del ${fechaLarga(rango.desde)}`)
    : `Reportes del ${fechaLarga(rango.desde)} al ${fechaLarga(rango.hasta)}`

  // Días del rango, con $0 en los días sin ventas (para el gráfico)
  const datosGrafico = []
  if (!unSoloDia) {
    const mapa = new Map(porDia.map(d => [d.fecha, d]))
    for (let f = rango.desde; f <= rango.hasta && datosGrafico.length < 370; f = sumarDias(f, 1)) {
      datosGrafico.push({ fecha: f, dia: diaCorto(f), total: Number(mapa.get(f)?.total || 0), transacciones: mapa.get(f)?.transacciones || 0 })
    }
  }

  const Delta = ({ valor }) => valor > 0
    ? <span className="ml-2 align-middle text-xs font-medium text-green-700 bg-green-50 px-1.5 py-0.5 rounded">+{clp(valor)}</span>
    : null

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">{titulo}</h1>
          <p className="text-xs text-gray-400">
            {ultimaAct ? `Actualizado a las ${horaCorta(ultimaAct)}` : ''}
            {incluyeHoy ? ' · se actualiza solo cada 30 segundos' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {aviso && <span className="text-xs text-gray-500 max-w-xs">{aviso}</span>}
          <button onClick={() => conExcel ? exportar() : avisoPro('Exportar reportes a Excel')} disabled={exportando || !reporte}
            className="flex items-center gap-2 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium disabled:opacity-60">
            <Download size={14}/>{exportando ? 'Generando…' : 'Exportar a Excel'}
            {!conExcel && <span className="text-[10px] font-semibold bg-white/25 px-1.5 py-0.5 rounded">PRO</span>}
          </button>
          <button onClick={() => cargarDatos({ manual: true })} disabled={actualizando}
            className="flex items-center gap-2 px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-60">
            <RefreshCw size={14} className={actualizando ? 'animate-spin' : ''}/>
            {actualizando ? 'Actualizando…' : 'Actualizar'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 flex items-center gap-2 flex-wrap">
        <Calendar size={15} className="text-gray-400 ml-1"/>
        {PRESETS.map(p => (
          <button key={p.id} onClick={() => cambiarRango(rangoPreset(p.id), p.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors
              ${preset === p.id ? 'bg-green-600 text-white' : 'bg-gray-50 border border-gray-200 text-gray-600 hover:border-green-300'}`}>
            {p.label}
          </button>
        ))}
        <div className="flex items-center gap-1.5 ml-auto text-xs text-gray-500">
          <span>Desde</span>
          <input type="date" value={rango.desde} max={fechaChile()}
            onChange={e => cambiarRango({ ...rango, desde: e.target.value })}
            className="px-2 py-1 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-green-200"/>
          <span>hasta</span>
          <input type="date" value={rango.hasta} max={fechaChile()}
            onChange={e => cambiarRango({ ...rango, hasta: e.target.value })}
            className="px-2 py-1 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-green-200"/>
        </div>
      </div>

      {cambios && (
        <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-xl text-sm text-green-800">
          <Sparkles size={18} className="mt-0.5 shrink-0"/>
          <div className="flex-1">
            <p className="font-medium">
              {cambios.cantidad} venta{cambios.cantidad > 1 ? 's' : ''} nueva{cambios.cantidad > 1 ? 's' : ''}
              {cambios.desde ? ` desde las ${horaCorta(cambios.desde)}` : ''}: +{clp(cambios.total)}
            </p>
            <p className="text-xs mt-0.5 text-green-700">
              {['efectivo', 'tarjeta', 'transferencia']
                .filter(m => cambios[m] > 0)
                .map(m => `${NOMBRE_MEDIO[m]} +${clp(cambios[m])}`)
                .join(' · ')}
            </p>
          </div>
          <button onClick={() => setCambios(null)} className="text-xs text-green-700 hover:underline">Ocultar</button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: devTotal > 0 ? 'Ventas netas' : 'Total ventas', value: clp(ventasNetas), icon: TrendingUp, color:'text-green-600', bg:'bg-green-50', delta: cambios?.total,
            sub: devTotal > 0 ? `Vendido ${clp(totalVentas)} · devuelto ${clp(devTotal)}` : '' },
          { label:'Neto (sin IVA)', value: clp(totalNeto - (devTotal - devIva)), icon: BarChart2, color:'text-blue-600', bg:'bg-blue-50' },
          { label:'IVA 19%',        value: clp(totalIva - devIva), icon: FileText,   color:'text-purple-600', bg:'bg-purple-50' },
          { label:'Transacciones',  value: transacciones,     icon: TrendingUp, color:'text-green-600',  bg:'bg-green-50',
            sub: transacciones ? `Promedio ${clp(promedio)} por venta` : '' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <div className={`w-8 h-8 ${s.bg} rounded-lg flex items-center justify-center mb-2`}>
              <s.icon size={16} className={s.color}/>
            </div>
            <p className="text-xs text-gray-400">{s.label}</p>
            <p className={`text-xl font-bold mt-0.5 ${s.color}`}>{s.value}<Delta valor={s.delta}/></p>
            {s.sub && <p className="text-xs text-gray-400 mt-0.5">{s.sub}</p>}
          </div>
        ))}
      </div>

      {porMedio && (
        <div className={`grid grid-cols-2 ${mostrarFiado ? 'lg:grid-cols-7' : 'lg:grid-cols-6'} gap-4`}>
          {['efectivo', 'tarjeta', 'transferencia'].map(m => (
            <div key={m} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <p className="text-xs text-gray-400">{m === 'transferencia' ? 'Transferencia' : NOMBRE_MEDIO[m]}</p>
              <p className="text-lg font-semibold text-gray-800 mt-0.5">
                {clp(Number(porMedio[m] || 0) - Number(devMedio[m] || 0))}<Delta valor={cambios?.[m]}/>
              </p>
              {Number(devMedio[m]) > 0 && <p className="text-xs text-red-600">−{clp(devMedio[m])} devuelto</p>}
            </div>
          ))}
          {mostrarFiado && <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <p className="text-xs text-gray-400">Fiado</p>
            <p className="text-lg font-semibold text-amber-700 mt-0.5">{clp(Number(porMedio.fiado || 0) - Number(devMedio.fiado || 0))}</p>
            {Number(devMedio.fiado) > 0 && <p className="text-xs text-red-600">−{clp(devMedio.fiado)} devuelto</p>}
            {Number(reporte?.abonos?.total) > 0 && <p className="text-xs text-green-700">Abonos recibidos {clp(reporte.abonos.total)}</p>}
          </div>}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <p className="text-xs text-gray-400">Descuentos dados</p>
            <p className="text-lg font-semibold text-amber-700 mt-0.5">{clp(descuentos)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <p className="text-xs text-gray-400">Ventas anuladas</p>
            <p className="text-lg font-semibold text-red-600 mt-0.5">{anuladas.cantidad} · {clp(anuladas.total)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <p className="text-xs text-gray-400">Devoluciones</p>
            <p className="text-lg font-semibold text-red-600 mt-0.5">{devoluciones.cantidad} · {clp(devoluciones.total)}</p>
          </div>
        </div>
      )}

      {!unSoloDia && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Ventas por día</h2>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={datosGrafico} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0"/>
                <XAxis dataKey="dia" tick={{ fontSize: 11, fill: '#9ca3af' }} interval="preserveStartEnd" tickLine={false} axisLine={false}/>
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} width={70}
                  tickFormatter={v => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`}/>
                <Tooltip formatter={(v) => [clp(v), 'Ventas']}
                  labelFormatter={(_, p) => p?.[0] ? `${fechaLarga(p[0].payload.fecha)} · ${p[0].payload.transacciones} ventas` : ''}/>
                <Bar dataKey="total" fill="#16a34a" radius={[4, 4, 0, 0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex justify-between items-center">
            <h2 className="text-sm font-semibold text-gray-700">Historial de ventas</h2>
            <span className="text-xs text-gray-400">
              {ventas.filter(v => !v.anulada).length} ventas
              {ventas.some(v => v.anulada) ? ` · ${ventas.filter(v => v.anulada).length} anuladas` : ''}
            </span>
          </div>
          {ventas.length === 0 ? (
            <div className="py-12 text-center text-gray-300 text-sm">Sin ventas en este período</div>
          ) : (
            <div className="divide-y divide-gray-50 max-h-[32rem] overflow-y-auto">
              {ventas.slice(0, MAX_FILAS).map(v => {
                const esNueva = cambios?.nuevasIds?.has(v.id)
                const pagos = Array.isArray(v.pagos) ? v.pagos : []
                return (
                  <div key={v.id} className={`px-4 py-3 flex items-start justify-between gap-3 ${v.anulada ? 'bg-red-50/60' : esNueva ? 'bg-green-50' : ''}`}>
                    <div>
                      <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
                        {v.tipo === 'factura' ? '📄' : '🧾'} Folio #{v.folio}
                        {v.anulada && <span className="text-[10px] font-semibold uppercase bg-red-600 text-white px-1.5 py-0.5 rounded">Anulada</span>}
                        {esNueva && !v.anulada && <span className="text-[10px] font-semibold uppercase bg-green-600 text-white px-1.5 py-0.5 rounded">Nueva</span>}
                      </p>
                      <p className="text-xs text-gray-400">
                        {fechaHora(v.created_at)} · {v.cliente_nombre || 'Consumidor final'}
                      </p>
                      <p className="text-xs text-gray-400">{v.cajero || 'Cajero'}{v.sucursal ? ` · ${v.sucursal}` : ''}</p>
                      {v.anulada && (
                        <p className="text-xs text-red-600 mt-1">
                          Anulada{v.anulada_at ? ` el ${fechaHora(v.anulada_at)}` : ''}
                          {v.anulada_por_nombre ? ` por ${v.anulada_por_nombre}` : ''}
                          {v.motivo_anulacion ? ` · "${v.motivo_anulacion}"` : ''}
                        </p>
                      )}
                      {Number(v.devuelto) > 0 && (
                        <p className="text-xs text-red-600 mt-1">
                          {Number(v.devuelto) >= Number(v.total) ? 'Devuelta completa' : 'Devolución parcial'}: −{clp(v.devuelto)}
                        </p>
                      )}
                      {Number(v.descuento) > 0 && (
                        <p className="text-xs text-amber-700 mt-1">
                          Descuento -{clp(v.descuento)}{v.subtotal ? ` (de ${clp(v.subtotal)})` : ''}
                        </p>
                      )}
                      {pagos.length > 0 && (
                        <p className="text-xs text-gray-500 mt-1">
                          {pagos.map(p => `${NOMBRE_MEDIO[p.medio] || p.medio} ${clp(p.monto)}`).join(' · ')}
                          {Number(v.vuelto) > 0 && <span className="text-gray-400"> · vuelto {clp(v.vuelto)}</span>}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-sm font-semibold ${v.anulada ? 'text-gray-400 line-through' : 'text-green-600'}`}>{clp(v.total)}</p>
                      <p className="text-xs text-gray-400 capitalize">
                        {v.tipo}{v.medio_pago ? ` · ${MEDIO_VENTA[v.medio_pago] || v.medio_pago}` : ''}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                        {!v.anulada && (
                          <button onClick={() => ticketCambio(v)} title="Ticket de cambio (sin precios)"
                            className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 hover:underline">
                            <Gift size={12}/> Cambio
                          </button>
                        )}
                        {!v.anulada && incluye('despachos') && (
                          <button onClick={() => setDespachando(v)}
                            className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 hover:underline">
                            <Truck size={12}/> Despacho
                          </button>
                        )}
                        <button onClick={() => reimprimir(v)}
                          className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 hover:underline">
                          <Printer size={12}/> Imprimir
                        </button>
                        {!v.anulada && Number(v.devuelto || 0) < Number(v.total) && (
                          <button onClick={() => setDevolviendo(v)}
                            className="inline-flex items-center gap-1 text-xs text-gray-600 hover:text-gray-900 hover:underline">
                            <RotateCcw size={12}/> Devolver
                          </button>
                        )}
                        {!v.anulada && !(Number(v.devuelto) > 0) && (
                          <button onClick={() => abrirAnular(v)}
                            className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 hover:underline">
                            <Ban size={12}/> Anular
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
              {ventas.length > MAX_FILAS && (
                <p className="px-4 py-3 text-xs text-gray-400 text-center">
                  Se muestran las {MAX_FILAS} más recientes de {ventas.length}. Exporta a Excel para ver todas.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <TrendingUp size={15} className="text-green-600"/> Productos más vendidos
            </h2>
            {topProductos.length === 0 ? (
              <p className="text-sm text-gray-300">Sin ventas en este período</p>
            ) : (
              <div className="space-y-3">
                {topProductos.map((p, i) => {
                  const cant = parseFloat(p.vendido)
                  const unidad = p.tipo === 'kilo' ? 'kg' : p.tipo === 'peso' ? 'g' : 'uds'
                  return (
                    <div key={p.nombre} className="flex items-center gap-3">
                      <span className="text-xs font-bold text-gray-300 w-4">{i+1}</span>
                      <span className="text-sm text-gray-700 flex-1 truncate">{p.nombre}</span>
                      <span className="text-xs text-gray-400">
                        {cant.toLocaleString('es-CL', { maximumFractionDigits: 3 })} {unidad}
                      </span>
                      <span className="text-xs font-semibold text-gray-700 w-20 text-right">{clp(p.total)}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {mostrarMermas && <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <TrendingDown size={15} className="text-red-600"/> Mermas
              {totalMermas > 0 && <span className="ml-auto text-sm font-semibold text-red-600">{clp(totalMermas)} a costo</span>}
            </h2>
            {mermas.length === 0 ? (
              <p className="text-sm text-gray-300">Sin mermas en este período</p>
            ) : (
              <div className="space-y-2">
                {mermas.map(m => (
                  <div key={m.nombre} className="flex items-center justify-between text-sm gap-3">
                    <span className="text-gray-700 flex-1 truncate">{m.nombre}</span>
                    <span className="text-xs text-gray-400">
                      {Number(m.cantidad).toLocaleString('es-CL', { maximumFractionDigits: 3 })} {m.tipo === 'unidad' ? 'uds' : 'kg'}
                    </span>
                    <span className="font-semibold text-red-600 w-20 text-right">{clp(m.costo)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>}

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <Users size={15} className="text-green-600"/> Ventas por cajero
            </h2>
            {porCajero.length === 0 ? (
              <p className="text-sm text-gray-300">Sin ventas en este período</p>
            ) : (
              <div className="space-y-2">
                {porCajero.map(c => (
                  <div key={c.cajero} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">{c.cajero}</span>
                    <span className="text-xs text-gray-400">{c.transacciones} ventas</span>
                    <span className="font-semibold text-gray-800 w-24 text-right">{clp(c.total)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {despachando && (
        <ModalDespacho venta={despachando} onClose={() => setDespachando(null)}
          onCreado={(msg) => { setDespachando(null); mostrarAviso(msg, 5000) }}/>
      )}

      {devolviendo && (
        <ModalDevolucion venta={devolviendo} onClose={() => setDevolviendo(null)}
          onHecho={(msg) => { setDevolviendo(null); mostrarAviso(msg, 6000); cargarDatos() }}/>
      )}

      {anulando && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-900">Anular folio #{anulando.folio}</h3>
                <p className="text-sm text-gray-500">{clp(anulando.total)} · {fechaHora(anulando.created_at)}</p>
              </div>
              <button onClick={() => setAnulando(null)} className="text-gray-400 hover:text-gray-600"><X size={18}/></button>
            </div>
            <div className="text-sm text-gray-600 bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">
              <p>• Se devuelve el stock de todos los productos.</p>
              <p>• La venta deja de contar en la caja y en los reportes.</p>
              <p>• Devuelve al cliente lo que pagó: {(Array.isArray(anulando.pagos) && anulando.pagos.length > 0)
                ? anulando.pagos.map(p => `${MEDIO_VENTA[p.medio] || p.medio} ${clp(p.monto)}`).join(' · ')
                : clp(anulando.total)}.</p>
              <p>• No se puede deshacer.</p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Motivo</label>
              <input autoFocus value={motivo} onChange={e => setMotivo(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') confirmarAnular() }}
                placeholder="Ej: se cobró mal el peso, cliente devolvió el producto"
                className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-200"/>
            </div>
            {errorAnular && <p className="text-sm text-red-600">{errorAnular}</p>}
            <div className="flex justify-end gap-2">
              <button onClick={() => setAnulando(null)} disabled={enviando}
                className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={confirmarAnular} disabled={enviando}
                className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-60">
                {enviando ? 'Anulando…' : 'Anular venta'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
