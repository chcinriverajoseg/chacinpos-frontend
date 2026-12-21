import { useState, useEffect, useMemo } from 'react'
import { FileText, CheckCircle, Info, Search, ChevronDown } from 'lucide-react'
import api from '../../api/axios'
import { clp, fechaHora } from '../../utils/formato'

// Tipos de documento (códigos del SII)
const TIPOS = {
  39: { label: 'Boleta',           corto: 'Boleta',     color: 'bg-green-50 text-green-700' },
  33: { label: 'Factura',          corto: 'Factura',    color: 'bg-blue-50 text-blue-700' },
  61: { label: 'Nota de crédito',  corto: 'N. crédito', color: 'bg-red-50 text-red-700' },
  56: { label: 'Nota de débito',   corto: 'N. débito',  color: 'bg-amber-50 text-amber-700' },
  52: { label: 'Guía de despacho', corto: 'Guía',       color: 'bg-purple-50 text-purple-700' },
}
const FILTROS = [
  { id: '',   label: 'Todos' },
  { id: '39', label: 'Boletas' },
  { id: '33', label: 'Facturas' },
  { id: '61', label: 'Notas de crédito' },
]
const ESTADOS = {
  interno:   { label: 'Interno',     color: 'bg-gray-100 text-gray-600',  ayuda: 'Comprobante interno: todavía no se envía al SII' },
  anulado:   { label: 'Anulado',     color: 'bg-red-50 text-red-600',     ayuda: 'La venta se anuló' },
  enviado:   { label: 'Enviado SII', color: 'bg-blue-50 text-blue-700',   ayuda: 'Enviado, esperando respuesta del SII' },
  aceptado:  { label: '✓ Aceptado',  color: 'bg-green-50 text-green-700', ayuda: 'Aceptado por el SII' },
  rechazado: { label: 'Rechazado',   color: 'bg-red-50 text-red-700',     ayuda: 'Rechazado por el SII' },
}

const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' })
const haceDias = (n) => new Date(Date.now() - n * 86400000).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' })
const nombreDoc = (tipo, numero) => `${TIPOS[tipo]?.label || 'Documento'} N°${numero}`

export default function DTE() {
  const [docs, setDocs]             = useState([])
  const [resumen, setResumen]       = useState({})
  const [recortado, setRecortado]   = useState(false)
  const [estadoSII, setEstadoSII]   = useState(null)
  const [cargando, setCargando]     = useState(true)
  const [error, setError]           = useState('')
  const [desde, setDesde]           = useState(haceDias(30))
  const [hasta, setHasta]           = useState(hoy())
  const [tipo, setTipo]             = useState('')
  const [texto, setTexto]           = useState('')
  const [busqueda, setBusqueda]     = useState('')
  const [abierto, setAbierto]       = useState(null)

  // La búsqueda se envía al dejar de escribir
  useEffect(() => {
    const t = setTimeout(() => setBusqueda(texto.trim()), 350)
    return () => clearTimeout(t)
  }, [texto])

  useEffect(() => {
    api.get('/dte/estado').then(r => setEstadoSII(r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    setCargando(true); setError('')
    const params = new URLSearchParams({ desde, hasta })
    if (tipo) params.set('tipo', tipo)
    if (busqueda) params.set('q', busqueda)
    api.get(`/documentos?${params}`)
      .then(r => { setDocs(r.data.documentos); setResumen(r.data.resumen || {}); setRecortado(r.data.recortado) })
      .catch(e => setError(e.response?.data?.error || 'No se pudieron cargar los documentos'))
      .finally(() => setCargando(false))
  }, [desde, hasta, tipo, busqueda])

  const tarjetas = useMemo(() => [
    { t: 39, titulo: 'Boletas' },
    { t: 33, titulo: 'Facturas' },
    { t: 61, titulo: 'Notas de crédito', resta: true },
  ].map(x => ({ ...x, cantidad: resumen[x.t]?.cantidad || 0, total: resumen[x.t]?.total || 0 })), [resumen])

  const conSII = estadoSII?.envia_al_sii

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <FileText size={20} className="text-green-600"/> Documentos
        </h1>
        <p className="text-sm text-gray-400 mt-0.5">Boletas, facturas y notas de crédito de tus ventas y devoluciones.</p>
      </div>

      {conSII ? (
        <div className="bg-green-50 border border-green-200 rounded-xl p-3.5 mb-5 flex gap-3 text-sm">
          <CheckCircle size={18} className="text-green-600 flex-shrink-0 mt-0.5"/>
          <p className="text-green-800">Conectado al SII mediante {estadoSII.proveedor}. Los documentos nuevos se envían al emitirse.</p>
        </div>
      ) : (
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-3.5 mb-5 flex gap-3 text-sm">
          <Info size={18} className="text-blue-600 flex-shrink-0 mt-0.5"/>
          <p className="text-blue-900">
            Por ahora son <strong>comprobantes internos</strong>: sirven para tu control, pero no reemplazan la boleta o factura del SII.
            Cuando se conecte la boleta electrónica, cada venta se enviará al SII automáticamente.
          </p>
        </div>
      )}

      {/* Totales del período */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-5">
        {tarjetas.map(x => (
          <div key={x.t} className="bg-white border border-gray-100 rounded-xl p-3 sm:p-4 min-w-0">
            <p className="text-xs text-gray-500">{x.titulo}</p>
            <p className={`text-base sm:text-xl font-semibold mt-1 truncate ${x.resta && x.total > 0 ? 'text-red-600' : 'text-gray-900'}`}>
              {x.resta && x.total > 0 ? '−' : ''}{clp(x.total)}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">{x.cantidad} {x.cantidad === 1 ? 'documento' : 'documentos'}</p>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="bg-white border border-gray-100 rounded-xl p-3 mb-4 flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg overflow-x-auto">
          {FILTROS.map(f => (
            <button key={f.id} onClick={() => setTipo(f.id)}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap transition-colors
                ${tipo === f.id ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-sm">
          <input type="date" value={desde} max={hasta} onChange={e => e.target.value && setDesde(e.target.value)}
            className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm min-w-0"/>
          <span className="text-gray-400">a</span>
          <input type="date" value={hasta} min={desde} max={hoy()} onChange={e => e.target.value && setHasta(e.target.value)}
            className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm min-w-0"/>
        </div>
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input value={texto} onChange={e => setTexto(e.target.value)} placeholder="N° de documento, folio de venta, cliente o RUT"
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"/>
        </div>
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3 mb-4">{error}</p>}
      {recortado && <p className="text-xs text-amber-700 bg-amber-50 rounded-lg p-2.5 mb-3">Se muestran los 1.000 más recientes. Elige un rango más corto para ver todos.</p>}

      {cargando ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full animate-spin"/>
        </div>
      ) : docs.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-xl flex flex-col items-center py-16 text-gray-400">
          <FileText size={36} className="mb-2 opacity-40"/>
          <p className="text-sm">No hay documentos con estos filtros</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <div className="hidden md:grid grid-cols-[160px_120px_1fr_150px_110px_120px] gap-3 px-4 py-2.5 bg-gray-50 border-b border-gray-100 text-xs font-medium text-gray-500">
            <span>Documento</span><span>Fecha</span><span>Cliente</span><span>Origen</span>
            <span className="text-right">Total</span><span className="text-center">Estado</span>
          </div>
          <div className="divide-y divide-gray-50">
            {docs.map(d => {
              const t = TIPOS[d.tipo_dte] || {}
              const est = ESTADOS[d.estado] || ESTADOS.interno
              const esNC = d.tipo_dte === 61
              const abiertoAqui = abierto === d.id
              const monto = <>{esNC ? '−' : ''}{clp(d.total)}</>
              const colorMonto = esNC ? 'text-red-600' : d.estado === 'anulado' ? 'text-gray-400 line-through' : 'text-gray-900'
              const origen = esNC && d.ref_numero ? `Ref. ${TIPOS[d.ref_tipo]?.corto} N°${d.ref_numero}` : d.folio_venta ? `Venta #${d.folio_venta}` : '—'
              return (
                <div key={d.id}>
                  <button onClick={() => setAbierto(abiertoAqui ? null : d.id)} className="w-full text-left px-4 py-3 hover:bg-gray-50 text-sm">
                    {/* Celular */}
                    <div className="md:hidden">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${t.color}`}>{t.corto}</span>
                        <span className="font-mono font-medium text-gray-900">N°{d.numero}</span>
                        <span className={`ml-auto font-semibold ${colorMonto}`}>{monto}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1.5 text-xs text-gray-500">
                        <span className="truncate">{fechaHora(d.created_at)} · {d.receptor_nombre || 'Consumidor final'}</span>
                        <span title={est.ayuda} className={`ml-auto flex-shrink-0 px-2 py-0.5 rounded-full font-medium ${est.color}`}>{est.label}</span>
                      </div>
                    </div>
                    {/* Computador */}
                    <div className="hidden md:grid grid-cols-[160px_120px_1fr_150px_110px_120px] gap-3 items-center">
                      <span className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${t.color}`}>{t.corto}</span>
                        <span className="font-mono font-medium text-gray-900">N°{d.numero}</span>
                      </span>
                      <span className="text-xs text-gray-500">{fechaHora(d.created_at)}</span>
                      <span className="text-gray-700 truncate">{d.receptor_nombre || <span className="text-gray-400">Consumidor final</span>}</span>
                      <span className="text-xs text-gray-500">{origen}</span>
                      <span className={`text-right font-semibold ${colorMonto}`}>{monto}</span>
                      <span className="flex items-center justify-center gap-1">
                        <span title={est.ayuda} className={`text-xs px-2 py-0.5 rounded-full font-medium ${est.color}`}>{est.label}</span>
                        <ChevronDown size={14} className={`text-gray-300 transition-transform ${abiertoAqui ? 'rotate-180' : ''}`}/>
                      </span>
                    </div>
                  </button>
                  {abiertoAqui && (
                    <div className="px-4 pb-4 pt-1 grid sm:grid-cols-2 gap-x-8 gap-y-1.5 text-sm bg-gray-50/60">
                      <Dato k="Documento" v={nombreDoc(d.tipo_dte, d.numero)}/>
                      <Dato k="Emitido por" v={d.usuario}/>
                      <Dato k="Venta" v={d.folio_venta ? `Folio #${d.folio_venta}` : null}/>
                      {esNC && <Dato k="Referencia" v={d.ref_numero ? nombreDoc(d.ref_tipo, d.ref_numero) : null}/>}
                      <Dato k="Motivo" v={d.motivo}/>
                      <Dato k="Cliente" v={d.receptor_nombre || 'Consumidor final'}/>
                      <Dato k="RUT" v={d.receptor_rut}/>
                      <Dato k="Giro" v={d.receptor_giro}/>
                      <Dato k="Dirección" v={[d.receptor_direccion, d.receptor_comuna].filter(Boolean).join(', ')}/>
                      <Dato k="Neto" v={clp(d.neto)}/>
                      <Dato k="IVA" v={clp(d.iva)}/>
                      <Dato k="Total" v={clp(d.total)}/>
                      <Dato k="Folio SII" v={d.folio_sii || 'Aún no se envía al SII'}/>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function Dato({ k, v }) {
  if (v === null || v === undefined || v === '') return null
  return (
    <p className="flex gap-2"><span className="text-gray-400 w-24 flex-shrink-0">{k}</span><span className="text-gray-800 break-words min-w-0">{v}</span></p>
  )
}
