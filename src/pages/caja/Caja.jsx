import { useState, useEffect } from 'react'
import { DollarSign, AlertTriangle, TrendingUp, TrendingDown, CheckCircle, XCircle, ArrowDownCircle, ArrowUpCircle, X } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { pendientesDe } from '../../utils/offline'
import { clp, labelDenom } from '../../utils/formato'
import api from '../../api/axios'

// Incluye las monedas de $50 y $10: con el redondeo del efectivo los montos terminan en 0
const BILLETES = [50000, 20000, 10000, 5000, 2000, 1000, 500, 100, 50, 10]
const MOTIVOS = {
  retiro:  ['Pago a proveedor', 'Retiro del dueño', 'Compra de insumos', 'Depósito en banco'],
  ingreso: ['Sencillo para vuelto', 'Aporte del dueño', 'Devolución de proveedor'],
}

// Ventana para registrar un retiro o ingreso de efectivo
function ModalAjuste({ efectivoActual, onClose, onGuardado }) {
  const [tipo, setTipo]       = useState('retiro')
  const [monto, setMonto]     = useState('')
  const [motivo, setMotivo]   = useState('')
  const [error, setError]     = useState('')
  const [enviando, setEnviando] = useState(false)
  const num = Math.round(parseFloat(monto) || 0)

  const guardar = async () => {
    if (num <= 0) return setError('Ingresa un monto mayor a $0')
    if (motivo.trim().length < 3) return setError('Escribe el motivo')
    if (tipo === 'retiro' && num > efectivoActual) return setError(`No hay suficiente efectivo (hay ${clp(efectivoActual)})`)
    setEnviando(true); setError('')
    try {
      await api.post('/turnos/ajuste', { tipo, monto: num, motivo: motivo.trim() })
      onGuardado(tipo === 'retiro' ? `Retiro de ${clp(num)} registrado` : `Ingreso de ${clp(num)} registrado`)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo registrar')
      setEnviando(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-base font-semibold text-gray-900">Retiro o ingreso de efectivo</h3>
            <p className="text-xs text-gray-500">Efectivo en caja ahora: {clp(efectivoActual)}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18}/></button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[['retiro', 'Retiro (sale plata)', ArrowUpCircle, 'red'], ['ingreso', 'Ingreso (entra plata)', ArrowDownCircle, 'green']].map(([id, label, Icon, c]) => (
            <button key={id} onClick={() => { setTipo(id); setMotivo(''); setError('') }}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-sm font-medium
                ${tipo === id
                  ? (c === 'red' ? 'bg-red-50 border-red-400 text-red-700' : 'bg-green-50 border-green-500 text-green-800')
                  : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
              <Icon size={15}/>{label}
            </button>
          ))}
        </div>

        <div>
          <label className="text-xs font-medium text-gray-600">Monto</label>
          <input type="number" min="0" autoFocus value={monto} onChange={e => setMonto(e.target.value)}
            onWheel={e => e.currentTarget.blur()}
            className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-green-200"
            placeholder="0"/>
        </div>

        <div>
          <label className="text-xs font-medium text-gray-600">Motivo</label>
          <div className="flex flex-wrap gap-1.5 mt-1 mb-2">
            {MOTIVOS[tipo].map(m => (
              <button key={m} onClick={() => setMotivo(m)}
                className={`px-2.5 py-1 rounded-lg text-xs border ${motivo === m ? 'border-green-500 bg-green-50 text-green-800' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                {m}
              </button>
            ))}
          </div>
          <input value={motivo} onChange={e => setMotivo(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') guardar() }}
            placeholder="Ej: pago a Distribuidora Sur, factura 123"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"/>
        </div>

        {num > 0 && !error && (
          <p className="text-sm text-gray-600">
            Efectivo en caja quedará en <span className="font-semibold">{clp(efectivoActual + (tipo === 'retiro' ? -num : num))}</span>
          </p>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2">
          <button onClick={onClose} disabled={enviando}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancelar</button>
          <button onClick={guardar} disabled={enviando}
            className={`px-4 py-2 text-sm text-white rounded-lg disabled:opacity-60 ${tipo === 'retiro' ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}>
            {enviando ? 'Guardando…' : tipo === 'retiro' ? 'Registrar retiro' : 'Registrar ingreso'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Caja() {
  const { cajaAbierta, abrirCaja, cerrarCaja, fondoInicial, cajaId } = useStore()
  const [movimientos, setMovimientos] = useState([])   // billetes de las ventas del turno (servidor)
  const [ajustes, setAjustes]         = useState([])   // retiros e ingresos de efectivo
  const [modalAjuste, setModalAjuste] = useState(false)
  const [aviso, setAviso]             = useState('')
  const [fondoForm, setFondoForm]   = useState({})
  const [conteoReal, setConteoReal] = useState({})
  const [tab, setTab]               = useState('billetes')
 
  const [observaciones, setObservaciones] = useState('')
  const [arqueo, setArqueo]         = useState(null)
  const [cargando, setCargando]     = useState(false)
  const [resumen, setResumen]       = useState(null)   // datos del turno calculados en el servidor
  const [turnoServidor, setTurnoServidor] = useState(null)

  // Trae el turno abierto y su resumen desde el servidor.
  // También sincroniza el estado local (por si se abrió o cerró la caja en otro equipo).
  const cargarResumen = async () => {
    try {
      const res = await api.get('/turnos/activo')
      const turno = res.data.turno
      setTurnoServidor(turno)
      setResumen(res.data.resumen)
      setMovimientos(res.data.movimientos || [])
      setAjustes(res.data.ajustes || [])
      const st = useStore.getState()
      if (turno && (!st.cajaAbierta || st.cajaId !== turno.id)) {
        abrirCaja(Number(turno.fondo_inicial) || 0, turno.id)
      } else if (!turno && st.cajaAbierta) {
        cerrarCaja()
      }
    } catch (err) {
      console.error('Error cargando turno:', err)
    }
  }

  useEffect(() => {
    cargarResumen()
    const intervalo = setInterval(cargarResumen, 30000)   // se actualiza cada 30 segundos
    return () => clearInterval(intervalo)
  }, [])

  useEffect(() => { if (tab === 'cierre') cargarResumen() }, [tab])

  // Cuando llegan al sistema las ventas hechas sin conexión, se actualizan los totales
  useEffect(() => {
    const recargar = () => cargarResumen()
    window.addEventListener('chacinpos-sincronizado', recargar)
    return () => window.removeEventListener('chacinpos-sincronizado', recargar)
  }, [])

  const fondoTotal = BILLETES.reduce((s, d) => s + d * (parseInt(fondoForm[d]) || 0), 0)
  const totalReal  = BILLETES.reduce((s, d) => s + d * (parseInt(conteoReal[d]) || 0), 0)

  // Conteo de billetes: fondo inicial + entradas − salidas. Las ventas anuladas no cuentan.
  const fondoBilletes = (() => {
    try {
      const d = turnoServidor?.detalle_billetes
      return (typeof d === 'string' ? JSON.parse(d) : d) || {}
    } catch { return {} }
  })()
  const billetes = {}
  BILLETES.forEach(d => { billetes[d] = { fondo: parseInt(fondoBilletes[d]) || 0, entrada: 0, salida: 0 } })
  movimientos.filter(m => !m.anulada).forEach(m => {
    const b = billetes[Number(m.denominacion)]
    if (!b) return
    if (m.tipo === 'entrada') b.entrada += Number(m.cantidad) || 0
    else b.salida += Number(m.cantidad) || 0
  })
  // Números oficiales: vienen del servidor (mismo cálculo que el cierre)
  const fondoTurno       = resumen?.fondo_inicial ?? fondoInicial
  const efectivoEsperado = resumen?.total_esperado ?? fondoTurno
  const totalVentas      = resumen?.total_ventas ?? 0
  const porMedio         = resumen?.por_medio || { efectivo: 0, tarjeta: 0, transferencia: 0 }
  const ingresos         = resumen?.ingresos || 0
  const retiros          = resumen?.retiros || 0
  const devEfectivo      = resumen?.devoluciones?.efectivo || 0

  const handleAbrirCaja = async () => {
    if (fondoTotal <= 0) return alert('Ingresa el fondo inicial')
    setCargando(true)
    try {
      const res = await api.post('/turnos/abrir', {
        fondo_inicial: fondoTotal,
        detalle_billetes: fondoForm
      })
      
      abrirCaja(fondoTotal, res.data.turno.id)
      await cargarResumen()
    } catch (err) {
      alert(err.response?.data?.error || 'Error al abrir caja')
    }
    setCargando(false)
  }

  const handleCerrarCaja = async () => {
    // Las ventas hechas sin internet tienen que estar en el sistema antes del arqueo
    const pendientes = pendientesDe(useStore.getState().user?.id)
    if (pendientes.length > 0) {
      const una = pendientes.length === 1
      return alert(`Hay ${pendientes.length} ${una ? 'venta hecha' : 'ventas hechas'} sin conexión que aún no ${una ? 'llega' : 'llegan'} al sistema. `
        + 'Espera a que se envíen (aviso arriba de la pantalla) antes de cerrar la caja, para que el arqueo cuadre.')
    }
    if (!navigator.onLine) return alert('Para cerrar la caja se necesita conexión a internet.')
    if (!confirm('¿Cerrar caja? Se guardará el arqueo del turno.')) return
    if (totalReal <= 0) return alert('Cuenta el efectivo real antes de cerrar')
    setCargando(true)
    try {
      const res = await api.post('/turnos/cerrar', {
        turno_id: turnoServidor?.id || cajaId,
        total_real: totalReal,
        detalle_real: conteoReal,
        observaciones
      })
      setArqueo({ ...res.data, fondo_inicial: fondoTurno })
      setResumen(null)
      setTurnoServidor(null)
      cerrarCaja()
      setFondoForm({})
      setConteoReal({})
    } catch (err) {
      alert(err.response?.data?.error || 'Error al cerrar caja')
    }
    setCargando(false)
  }

  if (arqueo) {
    const diff = parseFloat(arqueo.diferencia)
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <h1 className="text-lg font-semibold text-gray-900 mb-6">Resumen del turno</h1>
        <div className={`rounded-xl p-6 mb-6 border ${diff === 0 ? 'bg-green-50 border-green-200' : diff > 0 ? 'bg-blue-50 border-blue-200' : 'bg-red-50 border-red-200'}`}>
          <div className="flex items-center gap-3 mb-4">
            {diff === 0
              ? <CheckCircle size={24} className="text-green-600"/>
              : diff > 0
                ? <TrendingUp size={24} className="text-blue-600"/>
                : <XCircle size={24} className="text-red-600"/>
            }
            <h2 className={`text-lg font-semibold ${diff === 0 ? 'text-green-800' : diff > 0 ? 'text-blue-800' : 'text-red-800'}`}>
              {diff === 0 ? 'Caja cuadrada ✓' : diff > 0 ? `Sobrante: ${clp(Math.abs(diff))}` : `Faltante: ${clp(Math.abs(diff))}`}
            </h2>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-600">Fondo inicial</span><span className="font-medium">{clp(arqueo.fondo_inicial)}</span></div>
            <div className="flex justify-between"><span className="text-gray-600">Total ventas</span><span className="font-medium text-green-600">{clp(arqueo.total_ventas)}</span></div>
            {arqueo.por_medio && <>
              <div className="flex justify-between pl-3 text-xs"><span className="text-gray-500">· Efectivo</span><span>{clp(arqueo.por_medio.efectivo)}</span></div>
              <div className="flex justify-between pl-3 text-xs"><span className="text-gray-500">· Tarjeta (no está en caja)</span><span>{clp(arqueo.por_medio.tarjeta)}</span></div>
              <div className="flex justify-between pl-3 text-xs"><span className="text-gray-500">· Transferencia (no está en caja)</span><span>{clp(arqueo.por_medio.transferencia)}</span></div>
            </>}
            {Number(arqueo.ingresos) > 0 && (
              <div className="flex justify-between"><span className="text-gray-600">Ingresos de efectivo</span><span className="font-medium text-green-600">+{clp(arqueo.ingresos)}</span></div>
            )}
            {Number(arqueo.retiros) > 0 && (
              <div className="flex justify-between"><span className="text-gray-600">Retiros de efectivo</span><span className="font-medium text-red-600">-{clp(arqueo.retiros)}</span></div>
            )}
            {Number(arqueo.devoluciones?.efectivo) > 0 && (
              <div className="flex justify-between"><span className="text-gray-600">Devoluciones en efectivo</span><span className="font-medium text-red-600">-{clp(arqueo.devoluciones.efectivo)}</span></div>
            )}
            <div className="flex justify-between border-t border-gray-200 pt-2"><span className="text-gray-600">Efectivo esperado en caja</span><span className="font-medium">{clp(arqueo.total_esperado)}</span></div>
            <div className="flex justify-between"><span className="text-gray-600">Contado real</span><span className="font-medium">{clp(arqueo.turno.total_real)}</span></div>
            <div className={`flex justify-between font-semibold text-base border-t border-gray-200 pt-2 ${diff < 0 ? 'text-red-700' : diff > 0 ? 'text-blue-700' : 'text-green-700'}`}>
              <span>Diferencia</span><span>{clp(diff)}</span>
            </div>
          </div>
        </div>
        <button onClick={() => setArqueo(null)}
          className="w-full bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2.5 rounded-lg transition-colors">
          Volver al inicio
        </button>
      </div>
    )
  }

  if (!cajaAbierta) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <h1 className="text-lg font-semibold text-gray-900 mb-6">Apertura de caja</h1>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <p className="text-sm text-gray-500 mb-4">Registra el fondo inicial por denominación</p>
          <div className="space-y-3">
            {BILLETES.map(d => (
              <div key={d} className="flex items-center gap-4">
                <span className="w-24 text-sm font-medium text-gray-700">{labelDenom(d)}</span>
                <input type="number" min="0" value={fondoForm[d] || ''}
                  onChange={e => setFondoForm(f => ({...f,[d]:e.target.value}))}
                  className="w-24 px-3 py-2 border border-gray-200 rounded-lg text-sm text-center focus:outline-none focus:ring-2 focus:ring-green-200"
                  placeholder="0"/>
                <span className="text-sm text-gray-400">= {clp(d * (parseInt(fondoForm[d]) || 0))}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 pt-4 border-t border-gray-100 flex justify-between items-center">
            <div>
              <p className="text-xs text-gray-400">Total fondo inicial</p>
              <p className="text-2xl font-bold text-green-600">{clp(fondoTotal)}</p>
            </div>
            <button onClick={handleAbrirCaja} disabled={cargando}
              className="flex items-center gap-2 px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg text-sm transition-colors disabled:opacity-40">
              <DollarSign size={16}/> Abrir caja
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-lg font-semibold text-gray-900">Control de caja</h1>
        <div className="flex items-center gap-2">
        {aviso && <span className="text-xs text-green-700">{aviso}</span>}
        <button onClick={() => setModalAjuste(true)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium rounded-lg text-sm transition-colors">
          <ArrowUpCircle size={15}/> Retiro / Ingreso
        </button>
        <button onClick={() => setTab('cierre')}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg text-sm transition-colors">
          Cerrar caja
        </button>
        </div>
      </div>

      {modalAjuste && (
        <ModalAjuste efectivoActual={efectivoEsperado}
          onClose={() => setModalAjuste(false)}
          onGuardado={async (texto) => {
            setModalAjuste(false)
            setAviso(texto)
            setTimeout(() => setAviso(''), 4000)
            await cargarResumen()
          }} />
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label:'Fondo inicial',      value: clp(fondoTurno),       color:'text-gray-600' },
          { label:'Ventas del turno',   value: clp(totalVentas),      color:'text-green-600',
            sub: `${resumen?.transacciones ?? 0} ${Number(resumen?.transacciones) === 1 ? 'venta' : 'ventas'}` },
          { label:'Efectivo esperado',  value: clp(efectivoEsperado), color:'text-green-700',
            sub: `Fondo + ${clp(porMedio.efectivo)} en efectivo`
              + (resumen?.redondeo ? ` ${resumen.redondeo > 0 ? '+' : '−'} ${clp(Math.abs(resumen.redondeo))} redondeo` : '')
              + (ingresos ? ` + ${clp(ingresos)} ingresos` : '')
              + (retiros ? ` − ${clp(retiros)} retiros` : '')
              + (devEfectivo ? ` − ${clp(devEfectivo)} devoluciones` : '') },
          { label:'Tarjeta / Transf.',  value: clp(porMedio.tarjeta + porMedio.transferencia), color:'text-blue-600',
            sub: `${clp(porMedio.tarjeta)} tarjeta · ${clp(porMedio.transferencia)} transf.`
              + (porMedio.fiado ? ` · ${clp(porMedio.fiado)} fiado` : '') },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <p className="text-xs text-gray-400 mb-1">{s.label}</p>
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            {s.sub && <p className="text-xs text-gray-400 mt-0.5">{s.sub}</p>}
          </div>
        ))}
      </div>

      <div className="flex gap-1 mb-4 bg-gray-100 p-1 rounded-xl w-fit">
        {['billetes','movimientos','ajustes','cierre'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize
              ${tab===t ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
            {t === 'billetes' ? 'Conteo' : t === 'movimientos' ? 'Movimientos'
              : t === 'ajustes' ? `Retiros / Ingresos${ajustes.length ? ` (${ajustes.length})` : ''}` : 'Cierre de caja'}
          </button>
        ))}
      </div>

      {tab === 'billetes' && (
        <>
        <p className="text-xs text-gray-400 mb-3">
          Referencia aproximada: fondo inicial más los billetes marcados con los botones rápidos al cobrar
          (las ventas anuladas no se cuentan). El efectivo esperado oficial es el de arriba.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BILLETES.map(d => {
            const fondo   = billetes[d]?.fondo   || 0
            const entrada = billetes[d]?.entrada || 0
            const salida  = billetes[d]?.salida  || 0
            const neto    = fondo + entrada - salida
            const alerta  = false
            return (
              <div key={d} className={`bg-white rounded-xl border shadow-sm p-4 ${alerta ? 'border-red-200 bg-red-50' : 'border-gray-100'}`}>
                <p className="text-sm font-semibold text-gray-900 mb-3">{labelDenom(d)}</p>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="flex items-center gap-1 text-gray-400"><DollarSign size={11}/> Fondo</span>
                    <span className="font-medium text-gray-600">{fondo} bill.</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="flex items-center gap-1 text-gray-400"><TrendingDown size={11}/> Entrada</span>
                    <span className="font-medium text-green-600">{entrada} bill.</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="flex items-center gap-1 text-gray-400"><TrendingUp size={11}/> Salida</span>
                    <span className="font-medium text-red-500">{salida} bill.</span>
                  </div>
                  <div className="pt-2 border-t border-gray-100 flex justify-between text-xs">
                    <span className="text-gray-500">En caja</span>
                    <span className={`font-semibold ${alerta ? 'text-red-600' : 'text-gray-900'}`}>
                      {neto} = {clp(d * neto)}
                    </span>
                  </div>
                </div>
                {alerta && <p className="text-xs text-red-600 mt-2 flex items-center gap-1"><AlertTriangle size={10}/> Discrepancia</p>}
              </div>
            )
          })}
        </div>
        </>
      )}

      {tab === 'movimientos' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Hora</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Tipo</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Billete</th>
                <th className="text-center px-4 py-3 text-xs font-medium text-gray-500">Cantidad</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500">Venta</th>
              </tr>
            </thead>
            <tbody>
              {movimientos.slice().reverse().map((m) => (
                <tr key={m.id} className={`border-b border-gray-50 hover:bg-gray-50 ${m.anulada ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-2.5 text-gray-500 text-xs">
                    {new Date(m.created_at).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="px-4 py-2.5">
                    {m.tipo === 'entrada'
                      ? <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full font-medium">↓ Entrada</span>
                      : <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-medium">↑ Salida</span>}
                  </td>
                  <td className="px-4 py-2.5 font-medium">{labelDenom(Number(m.denominacion))}</td>
                  <td className="px-4 py-2.5 text-center">{m.cantidad}</td>
                  <td className="px-4 py-2.5 text-right text-gray-600">
                    Folio #{m.folio} · {clp(m.total)}
                    {m.anulada && <span className="ml-2 text-[10px] font-semibold uppercase bg-red-600 text-white px-1.5 py-0.5 rounded">Anulada</span>}
                  </td>
                </tr>
              ))}
              {movimientos.length === 0 && (
                <tr><td colSpan={5} className="text-center py-12 text-gray-300 text-sm">Sin movimientos registrados</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'ajustes' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="grid grid-cols-2 border-b border-gray-100">
            <div className="p-4"><p className="text-xs text-gray-400">Ingresos</p><p className="text-lg font-semibold text-green-600">+{clp(ingresos)}</p></div>
            <div className="p-4 border-l border-gray-100"><p className="text-xs text-gray-400">Retiros</p><p className="text-lg font-semibold text-red-600">-{clp(retiros)}</p></div>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Hora</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Tipo</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Motivo</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Usuario</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500">Monto</th>
              </tr>
            </thead>
            <tbody>
              {ajustes.map(a => (
                <tr key={a.id} className="border-b border-gray-50">
                  <td className="px-4 py-2.5 text-gray-500 text-xs">
                    {new Date(a.created_at).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="px-4 py-2.5">
                    {a.tipo === 'ingreso'
                      ? <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full font-medium">↓ Ingreso</span>
                      : <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-medium">↑ Retiro</span>}
                  </td>
                  <td className="px-4 py-2.5 text-gray-700">{a.motivo}</td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs">{a.usuario || '—'}</td>
                  <td className={`px-4 py-2.5 text-right font-medium ${a.tipo === 'ingreso' ? 'text-green-600' : 'text-red-600'}`}>
                    {a.tipo === 'ingreso' ? '+' : '-'}{clp(a.monto)}
                  </td>
                </tr>
              ))}
              {ajustes.length === 0 && (
                <tr><td colSpan={5} className="text-center py-12 text-gray-300 text-sm">Sin retiros ni ingresos en este turno</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'cierre' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 max-w-2xl">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Arqueo de cierre — cuenta el efectivo real</h2>
          <div className="space-y-3 mb-5">
            {BILLETES.map(d => (
              <div key={d} className="flex items-center gap-4">
                <span className="w-24 text-sm font-medium text-gray-700">{labelDenom(d)}</span>
                <input type="number" min="0" value={conteoReal[d] || ''}
                  onChange={e => setConteoReal(f => ({...f,[d]:e.target.value}))}
                  className="w-24 px-3 py-2 border border-gray-200 rounded-lg text-sm text-center focus:outline-none focus:ring-2 focus:ring-green-200"
                  placeholder="0"/>
                <span className="text-sm text-gray-400">= {clp(d * (parseInt(conteoReal[d]) || 0))}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-100 pt-4 mb-4">
            <div className="flex justify-between mb-2 text-sm">
              <span className="text-gray-500">Efectivo esperado</span>
              <span className="font-semibold">{clp(efectivoEsperado)}</span>
            </div>
            <div className="flex justify-between mb-2 text-sm">
              <span className="text-gray-500">Contado real</span>
              <span className="font-semibold text-green-600">{clp(totalReal)}</span>
            </div>
            {totalReal > 0 && (
              <div className={`flex justify-between text-base font-bold border-t border-gray-100 pt-2 ${
                totalReal - efectivoEsperado < 0 ? 'text-red-600' : totalReal - efectivoEsperado > 0 ? 'text-blue-600' : 'text-green-600'
              }`}>
                <span>Diferencia</span>
                <span>{clp(totalReal - efectivoEsperado)}</span>
              </div>
            )}
          </div>

          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-500 mb-1">Observaciones</label>
            <input value={observaciones} onChange={e => setObservaciones(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"
              placeholder="Opcional — notas del turno"/>
          </div>

          <button onClick={handleCerrarCaja} disabled={cargando || totalReal <= 0}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-medium px-4 py-2.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
            {cargando ? 'Cerrando...' : 'Confirmar cierre de caja'}
          </button>
        </div>
      )}
    </div>
  )
}