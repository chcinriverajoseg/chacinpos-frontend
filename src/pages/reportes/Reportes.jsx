import { useState, useEffect, useRef } from 'react'
import { BarChart2, TrendingUp, FileText, RefreshCw, Sparkles, Ban, X, Printer } from 'lucide-react'
import { getConfiguracion } from '../../api/config'
import { imprimirTicket } from '../../utils/ticket'
import api from '../../api/axios'
import { clp, fechaHora } from '../../utils/formato'

const NOMBRE_MEDIO = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transf.' }
const MEDIO_VENTA  = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia', mixto: 'Mixto' }
const INTERVALO_MS = 30000   // actualización automática cada 30 segundos

const horaCorta = (d) => d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

// "Foto" de los números para comparar con la próxima actualización
const foto = (resumen, porMedio, ventas) => ({
  total: parseFloat(resumen?.total || 0),
  efectivo: Number(porMedio?.efectivo || 0),
  tarjeta: Number(porMedio?.tarjeta || 0),
  transferencia: Number(porMedio?.transferencia || 0),
  ids: new Set(ventas.map(v => v.id)),
})

export default function Reportes() {
  const [resumen, setResumen]           = useState(null)
  const [ventas, setVentas]             = useState([])
  const [topProductos, setTopProductos] = useState([])
  const [porMedio, setPorMedio]         = useState(null)
  const [cargando, setCargando]         = useState(true)    // primera carga
  const [actualizando, setActualizando] = useState(false)   // recargas posteriores
  const [ultimaAct, setUltimaAct]       = useState(null)
  const [cambios, setCambios]           = useState(null)    // qué cambió desde la actualización anterior
  const [aviso, setAviso]               = useState('')
  const [anulando, setAnulando]         = useState(null)    // venta que se está por anular
  const [motivo, setMotivo]             = useState('')
  const [errorAnular, setErrorAnular]   = useState('')
  const [enviando, setEnviando]         = useState(false)
  const anterior     = useRef(null)
  const ultimaActRef = useRef(null)
  const ocupado      = useRef(false)

  const mostrarAviso = (texto, ms = 3000) => {
    setAviso(texto)
    setTimeout(() => setAviso(''), ms)
  }

  const cargarDatos = async ({ manual = false } = {}) => {
    if (ocupado.current) return
    ocupado.current = true
    setActualizando(true)
    try {
      const [reporteRes, ventasRes] = await Promise.all([
        api.get('/ventas/reporte'),
        api.get('/ventas', { params: { fecha: 'hoy' } }),
      ])
      const nResumen  = reporteRes.data.resumen
      const nPorMedio = reporteRes.data.por_medio || null
      const nVentas   = ventasRes.data.ventas || []

      // Comparar con la actualización anterior
      const nueva = foto(nResumen, nPorMedio, nVentas)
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

      setResumen(nResumen)
      setPorMedio(nPorMedio)
      setTopProductos(reporteRes.data.top_productos || [])
      setVentas(nVentas)
      const ahora = new Date()
      setUltimaAct(ahora)
      ultimaActRef.current = ahora
    } catch (err) {
      console.error('Error cargando reportes:', err)
      mostrarAviso('No se pudo actualizar. Revisa tu conexión.', 4000)
    } finally {
      setCargando(false)
      setActualizando(false)
      ocupado.current = false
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

  useEffect(() => {
    cargarDatos()
    const id = setInterval(() => cargarDatos(), INTERVALO_MS)
    return () => clearInterval(id)
  }, [])

  if (cargando) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full animate-spin"/>
    </div>
  )

  const totalVentas   = parseFloat(resumen?.total || 0)
  const totalNeto     = parseFloat(resumen?.neto || 0)
  const totalIva      = totalVentas - totalNeto
  const transacciones = parseInt(resumen?.transacciones || 0)

  const Delta = ({ valor }) => valor > 0
    ? <span className="ml-2 align-middle text-xs font-medium text-green-700 bg-green-50 px-1.5 py-0.5 rounded">+{clp(valor)}</span>
    : null

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Reportes del día</h1>
          <p className="text-xs text-gray-400">
            {ultimaAct ? `Actualizado a las ${horaCorta(ultimaAct)} · ` : ''}se actualiza solo cada 30 segundos
          </p>
        </div>
        <div className="flex items-center gap-3">
          {aviso && <span className="text-xs text-gray-500">{aviso}</span>}
          <button onClick={() => cargarDatos({ manual: true })} disabled={actualizando}
            className="flex items-center gap-2 px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-60">
            <RefreshCw size={14} className={actualizando ? 'animate-spin' : ''}/>
            {actualizando ? 'Actualizando…' : 'Actualizar'}
          </button>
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
          { label:'Total ventas',   value: clp(totalVentas),  icon: TrendingUp, color:'text-green-600',  bg:'bg-green-50', delta: cambios?.total },
          { label:'Neto (sin IVA)', value: clp(totalNeto),    icon: BarChart2,  color:'text-blue-600',   bg:'bg-blue-50'   },
          { label:'IVA 19%',        value: clp(totalIva),     icon: FileText,   color:'text-purple-600', bg:'bg-purple-50' },
          { label:'Transacciones',  value: transacciones,     icon: TrendingUp, color:'text-green-600',  bg:'bg-green-50'  },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <div className={`w-8 h-8 ${s.bg} rounded-lg flex items-center justify-center mb-2`}>
              <s.icon size={16} className={s.color}/>
            </div>
            <p className="text-xs text-gray-400">{s.label}</p>
            <p className={`text-xl font-bold mt-0.5 ${s.color}`}>{s.value}<Delta valor={s.delta}/></p>
          </div>
        ))}
      </div>

      {porMedio && (
        <div className="grid grid-cols-3 gap-4">
          {['efectivo', 'tarjeta', 'transferencia'].map(m => (
            <div key={m} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <p className="text-xs text-gray-400">{m === 'transferencia' ? 'Transferencia' : NOMBRE_MEDIO[m]}</p>
              <p className="text-lg font-semibold text-gray-800 mt-0.5">
                {clp(porMedio[m] || 0)}<Delta valor={cambios?.[m]}/>
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex justify-between items-center">
            <h2 className="text-sm font-semibold text-gray-700">Historial de ventas de hoy</h2>
            <span className="text-xs text-gray-400">
              {ventas.filter(v => !v.anulada).length} ventas
              {ventas.some(v => v.anulada) ? ` · ${ventas.filter(v => v.anulada).length} anuladas` : ''}
            </span>
          </div>
          {ventas.length === 0 ? (
            <div className="py-12 text-center text-gray-300 text-sm">Sin ventas hoy todavía</div>
          ) : (
            <div className="divide-y divide-gray-50 max-h-96 overflow-y-auto">
              {ventas.map(v => {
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
                      <div className="mt-1 flex items-center justify-end gap-3">
                        <button onClick={() => reimprimir(v)}
                          className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 hover:underline">
                          <Printer size={12}/> Imprimir
                        </button>
                        {!v.anulada && (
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
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <TrendingUp size={15} className="text-green-600"/> Productos más vendidos hoy
          </h2>
          {topProductos.length === 0 ? (
            <p className="text-sm text-gray-300">Sin ventas hoy todavía</p>
          ) : (
            <div className="space-y-3">
              {topProductos.map((p, i) => {
                const cant = parseFloat(p.vendido)
                const unidad = p.tipo === 'kilo' ? 'kg' : p.tipo === 'peso' ? 'g' : 'uds'
                return (
                  <div key={p.nombre} className="flex items-center gap-3">
                    <span className="text-xs font-bold text-gray-300 w-4">{i+1}</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-green-500 h-full rounded-full"
                        style={{ width: `${(cant / parseFloat(topProductos[0]?.vendido || 1)) * 100}%` }}/>
                    </div>
                    <span className="text-sm text-gray-700 flex-1 truncate">{p.nombre}</span>
                    <span className="text-xs font-semibold text-gray-500">
                      {cant.toLocaleString('es-CL', { maximumFractionDigits: 3 })} {unidad}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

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
