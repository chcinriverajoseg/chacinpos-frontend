import { useState, useEffect } from 'react'
import { X, FileText, Building2, Check, Banknote, CreditCard, ArrowLeftRight, Layers, Printer, BookOpen } from 'lucide-react'
import SelectorCliente from './SelectorCliente'
import { useStore } from '../../store/useStore'
import { clp, calcIVA, calcNeto, desgloseVuelto, labelDenom, totalItem, redondearEfectivo, leerNumero } from '../../utils/formato'
import api from '../../api/axios'
import { getConfiguracion } from '../../api/config'
import { usePlan, avisoPro } from '../../utils/plan'
import { useEnLinea } from '../../utils/useConexion'
import { agregarPendiente, esErrorDeRed, folioProvisional, guardarConfigLocal, leerConfigLocal } from '../../utils/offline'
import { imprimirTicket, anchoTicket, setAnchoTicket, impresionAuto, setImpresionAuto } from '../../utils/ticket'

const BILLETES_RAPIDOS = [50000, 20000, 10000, 5000, 2000, 1000, 500]

const MEDIOS_PAGO = [
  { id: 'efectivo',      label: 'Efectivo',      icon: Banknote },
  { id: 'tarjeta',       label: 'Tarjeta',       icon: CreditCard },
  { id: 'transferencia', label: 'Transferencia', icon: ArrowLeftRight },
  { id: 'fiado',         label: 'Fiado',         icon: BookOpen },
  { id: 'mixto',         label: 'Mixto',         icon: Layers },
]
// Identificador único de este cobro: si la señal se corta y el cajero reintenta,
// el servidor reconoce la misma venta y no la registra dos veces.
const nuevoIdOperacion = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16)
  })
}

const NOMBRE_MEDIO = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia', fiado: 'Fiado' }

export default function ModalCobro({ carro, subtotal, descuentoTotal, resumen, onClose, onConfirm }) {
  // El plan Básico no incluye fiado: no se ofrece como medio de pago
  const { incluye } = usePlan()
  const conFiado = incluye('fiado')
  const conFactura = incluye('factura')
  // Sin internet: un solo medio (efectivo, tarjeta o transferencia) y solo boleta
  const enLinea = useEnLinea()
  const medios = MEDIOS_PAGO.filter(m => (conFiado || m.id !== 'fiado') && (enLinea || !['fiado', 'mixto'].includes(m.id)))
  const { negocio, user, listaPrecio, cotizacionId } = useStore()

  const [tipoDoc, setTipoDoc]             = useState('boleta')
  const [cliNombre, setCliNombre]         = useState('')
  const [cliRut, setCliRut]               = useState('')
  const [cliGiro, setCliGiro]             = useState('')
  const [cliDir, setCliDir]               = useState('')
  const [montoRecibido, setMontoRecibido] = useState('')
  const [billetesSelec, setBilletesSelec] = useState([])
  const [paso, setPaso]                   = useState('cobro')
  const [loading, setLoading]             = useState(false)
  const [ventaData, setVentaData]         = useState(null)
  const [config, setConfig]               = useState(null)
  const [medio, setMedio]                 = useState('efectivo')
  const [montoTarjeta, setMontoTarjeta]   = useState('')
  const [montoTransf, setMontoTransf]     = useState('')
  const [montoFiado, setMontoFiado]       = useState('')
  const [clienteFiado, setClienteFiado]   = useState(null)   // cliente al que se le fía
  const [pagosVenta, setPagosVenta]       = useState([])
  const [itemsVenta, setItemsVenta]       = useState([])   // líneas calculadas por el servidor
  const [ancho, setAncho]                 = useState(anchoTicket())
  const [auto, setAuto]                   = useState(impresionAuto())
  const [idOperacion]                     = useState(nuevoIdOperacion)

  // Si se corta internet con el cobro abierto, se vuelve a una opción que funciona sin conexión
  useEffect(() => {
    if (enLinea) return
    if (['mixto', 'fiado'].includes(medio)) setMedio('efectivo')
    if (tipoDoc === 'factura') setTipoDoc('boleta')
  }, [enLinea])

  // Datos reales del negocio (Configuración) para el comprobante
  useEffect(() => {
    getConfiguracion()
      .then(res => {
        setConfig(res.data.configuracion || null)
        guardarConfigLocal(user?.negocio_id, res.data.configuracion || null)
      })
      .catch(() => setConfig(leerConfigLocal(user?.negocio_id)))
  }, [])

  const datosNegocio = {
    nombre:    config?.nombre_negocio || negocio?.nombre || '',
    rut:       config?.rut            || negocio?.rut    || '',
    giro:      config?.giro           || negocio?.giro   || '',
    direccion: config?.direccion      || negocio?.direccion || '',
    telefono:  config?.telefono       || negocio?.telefono  || '',
    mensaje:   config?.mensaje_boleta || 'Gracias por su compra',
  }

  const imprimir = (venta = ventaData, items = itemsVenta, pagos = pagosVenta) => {
    imprimirTicket({
      negocio: datosNegocio,
      venta: { ...venta, cajero: user?.nombre },
      items: items.length > 0 ? items : carro.map(i => ({ ...i, total: totalItem(i) })),
      pagos,
      ancho,
    })
  }
  const cambiarAncho = (mm) => { setAncho(mm); setAnchoTicket(mm) }
  const cambiarAuto  = (v)  => { setAuto(v); setImpresionAuto(v) }

  const iva      = calcIVA(subtotal)
  const neto     = calcNeto(subtotal)
  const recibido = (leerNumero(montoRecibido) || 0)

  // Cuánto se paga sin efectivo y cuánto efectivo falta cobrar
  const tarjeta  = medio === 'tarjeta' ? subtotal : medio === 'mixto' ? ((leerNumero(montoTarjeta) || 0)) : 0
  const transf   = medio === 'transferencia' ? subtotal : medio === 'mixto' ? ((leerNumero(montoTransf) || 0)) : 0
  const fiado    = medio === 'fiado' ? subtotal : medio === 'mixto' ? ((leerNumero(montoFiado) || 0)) : 0
  const noEfectivo      = tarjeta + transf + fiado
  const limiteFiado     = Number(clienteFiado?.limite_credito) || 0
  const fiadoExcede     = fiado > 0 && limiteFiado > 0 && (Number(clienteFiado?.saldo) || 0) + fiado > limiteFiado
  const excedeTotal     = noEfectivo > subtotal
  const efectivoExacto  = Math.max(0, subtotal - noEfectivo)
  // Redondeo legal del efectivo: se cobra a la decena; la boleta mantiene el total exacto
  const efectivoACobrar = redondearEfectivo(efectivoExacto)
  const redondeoEf      = efectivoACobrar - efectivoExacto
  const usaEfectivo     = efectivoExacto > 0
  const vuelto   = usaEfectivo ? recibido - efectivoACobrar : 0
  const desgloseVueltoBilletes = vuelto > 0 ? desgloseVuelto(vuelto) : []

  const agregarBillete = (denom) => {
    const nuevos = [...billetesSelec, denom]
    setBilletesSelec(nuevos)
    setMontoRecibido(String(nuevos.reduce((s, d) => s + d, 0)))
  }

  const limpiarMonto = () => { setBilletesSelec([]); setMontoRecibido('') }

  const puedeEmitir = subtotal > 0 && !excedeTotal &&
    (fiado === 0 || (clienteFiado && !fiadoExcede)) &&
    (!usaEfectivo || recibido >= efectivoACobrar) &&
    (tipoDoc === 'boleta' || (tipoDoc === 'factura' && cliRut && cliGiro))

  const handleEmitir = async () => {
    setLoading(true)
    const conteoEntrada = {}
    billetesSelec.forEach(d => { conteoEntrada[d] = (conteoEntrada[d] || 0) + 1 })
    const billetesRecibidos = Object.entries(conteoEntrada).map(([d, c]) => ({ denominacion: parseInt(d), cantidad: c }))

    const cuerpo = {
        id_operacion: idOperacion,
        tipo: tipoDoc,
        items: carro,
        descuento_total: descuentoTotal || null,
        total: subtotal,
        neto,
        iva,
        recibido: usaEfectivo ? recibido : 0,
        vuelto: Math.max(0, vuelto),
        pagos: [
          ...(usaEfectivo ? [{ medio: 'efectivo', monto: recibido }] : []),
          ...(tarjeta > 0 ? [{ medio: 'tarjeta', monto: tarjeta }] : []),
          ...(transf  > 0 ? [{ medio: 'transferencia', monto: transf }] : []),
          ...(fiado   > 0 ? [{ medio: 'fiado', monto: fiado }] : []),
        ],
        cliente_id: fiado > 0 ? clienteFiado?.id : null,
        lista_precio_id: listaPrecio?.id || null,
        cotizacion_id: cotizacionId || null,
        cliente: { nombre: cliNombre || (fiado > 0 ? clienteFiado?.nombre : '') || 'Consumidor final', rut: cliRut, giro: cliGiro, direccion: cliDir },
        billetes_recibidos: usaEfectivo ? billetesRecibidos : [],
        billetes_vuelto: usaEfectivo ? desgloseVueltoBilletes : [],
    }

    // Venta guardada en el equipo para enviarla cuando vuelva internet
    const guardarSinConexion = () => {
      const permitido = tipoDoc === 'boleta' && medio !== 'mixto' && medio !== 'fiado'
      if (!permitido) {
        alert('Sin conexión solo se puede vender en boleta, con efectivo, tarjeta o transferencia. Para fiado, pago mixto o factura espera que vuelva internet.')
        return
      }
      const creadaEn = new Date().toISOString()
      const ok = agregarPendiente({
        id_operacion: idOperacion, usuario_id: user?.id, negocio_id: user?.negocio_id,
        creada_en: creadaEn, total: subtotal,
        cuerpo: { ...cuerpo, offline: { creada_en: creadaEn, total_cobrado: subtotal } },
      })
      if (!ok) {
        alert('No se pudo guardar la venta en este equipo (memoria llena). Anótala a mano.')
        return
      }
      const pagosLocales = [{ medio, monto: subtotal }]
      const items = carro.map(i => ({ ...i, total: totalItem(i) }))
      const ventaLocal = {
        folio: folioProvisional(idOperacion), provisional: true, tipo: 'boleta',
        total: subtotal, neto, iva, recibido: usaEfectivo ? recibido : 0, vuelto: Math.max(0, vuelto),
        redondeo: usaEfectivo ? redondeoEf : 0, created_at: creadaEn,
        cliente_nombre: cliNombre || 'Consumidor final',
      }
      setPagosVenta(pagosLocales)
      setItemsVenta(items)
      setVentaData(ventaLocal)
      setPaso('documento')
      if (impresionAuto()) imprimir(ventaLocal, items, pagosLocales)
    }

    if (!enLinea) {
      guardarSinConexion()
      setLoading(false)
      return
    }

    try {
      const res = await api.post('/ventas', cuerpo, { timeout: 20000 })

      setPagosVenta(res.data.pagos || [])
      setItemsVenta(res.data.items || [])

      const ventaNueva = { ...res.data.venta, folio: res.data.folio }
      setVentaData(ventaNueva)
      setPaso('documento')
      if (impresionAuto()) imprimir(ventaNueva, res.data.items || [], res.data.pagos || [])
    } catch (err) {
      console.error('Error registrando venta:', err)
      if (esErrorDeRed(err)) {
        // Se cortó internet (o el servidor no responde): se guarda en el equipo.
        // Si el servidor alcanzó a registrarla, al reenviarla no se duplica (mismo id_operacion).
        guardarSinConexion()
        setLoading(false)
        return
      }
      alert(err.response?.data?.error ||
        'No se pudo confirmar la venta (revisa la conexión). Vuelve a presionar el botón: si ya se había registrado, no se duplicará.')
    }
    setLoading(false)
  }

  if (paso === 'documento') {
    const folio = ventaData?.folio
    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
          <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex justify-between items-center">
            <h2 className="font-semibold text-gray-900">
              Comprobante de venta
            </h2>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X size={18}/></button>
          </div>

          <div className="p-6 max-h-[60vh] overflow-y-auto">
            <div className="border border-gray-200 rounded-xl p-5 font-mono text-xs">
              <div className="text-center mb-4 border-b border-dashed border-gray-200 pb-4">
                <p className="font-bold text-base font-sans">{datosNegocio.nombre}</p>
                {datosNegocio.rut       && <p className="text-gray-500 font-sans">RUT: {datosNegocio.rut}</p>}
                {datosNegocio.giro      && <p className="text-gray-500 font-sans">{datosNegocio.giro}</p>}
                {datosNegocio.direccion && <p className="text-gray-500 font-sans">{datosNegocio.direccion}</p>}
                {datosNegocio.telefono  && <p className="text-gray-500 font-sans">Tel: {datosNegocio.telefono}</p>}
                <p className="font-bold text-lg mt-2 font-sans">COMPROBANTE DE VENTA</p>
                <p className="text-gray-400">N° {String(folio).padStart(6,'0')}</p>
                {ventaData?.provisional && (
                  <div className="mt-1 bg-orange-50 text-orange-700 px-2 py-1 rounded text-xs font-sans">
                    Sin conexión: guardada en este equipo. Se enviará sola cuando vuelva internet.
                  </div>
                )}
                <div className="inline-block mt-1 bg-amber-50 text-amber-700 px-2 py-0.5 rounded text-xs font-sans">
                  Documento no válido como boleta o factura ante el SII
                </div>
              </div>

              {tipoDoc === 'factura' && (
                <div className="mb-3 border-b border-dashed border-gray-200 pb-3 font-sans text-xs">
                  <p><span className="text-gray-400">Cliente:</span> {cliNombre}</p>
                  <p><span className="text-gray-400">RUT:</span> {cliRut}</p>
                  <p><span className="text-gray-400">Giro:</span> {cliGiro}</p>
                  <p><span className="text-gray-400">Dir:</span> {cliDir}</p>
                </div>
              )}

              <table className="w-full mb-3">
                <thead>
                  <tr className="border-b border-dashed border-gray-200">
                    <th className="text-left pb-1 text-gray-400 font-normal">Producto</th>
                    <th className="text-right pb-1 text-gray-400 font-normal">Cant</th>
                    <th className="text-right pb-1 text-gray-400 font-normal">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(itemsVenta.length > 0 ? itemsVenta : carro).map((item, i) => {
                    const bruto = item.bruto ?? totalItem(item)
                    const desc  = Number(item.descuento) || 0
                    return (
                      <tr key={i}>
                        <td className="py-0.5 align-top">
                          {item.nombre}
                          {desc > 0 && <div className="text-gray-400">  Desc. -{clp(desc)}</div>}
                        </td>
                        <td className="text-right align-top">{Number(item.cantidad)}{item.tipo==='kilo'?'kg':item.tipo==='peso'?'g':''}</td>
                        <td className="text-right align-top">
                          {clp(bruto)}
                          {desc > 0 && <div>{clp(bruto - desc)}</div>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>

              <div className="border-t border-dashed border-gray-200 pt-2 space-y-0.5 text-right">
                {Number(ventaData?.descuento) > 0 && <>
                  <p><span className="text-gray-400">Subtotal:</span> {clp(ventaData.subtotal)}</p>
                  <p><span className="text-gray-400">Descuento:</span> -{clp(ventaData.descuento)}</p>
                </>}
                <p><span className="text-gray-400">Neto:</span> {clp(ventaData?.neto ?? neto)}</p>
                <p><span className="text-gray-400">IVA 19%:</span> {clp(ventaData?.iva ?? iva)}</p>
                <p className="font-bold text-base font-sans">Total: {clp(ventaData?.total ?? subtotal)}</p>
                {pagosVenta.map(p => (
                  <p key={p.medio} className="text-gray-500">{NOMBRE_MEDIO[p.medio] || p.medio}: {clp(p.monto)}</p>
                ))}
                {Number(ventaData?.redondeo) !== 0 && ventaData?.redondeo != null && (
                  <p className="text-gray-400">Redondeo efectivo: {Number(ventaData.redondeo) > 0 ? '+' : '-'}{clp(Math.abs(Number(ventaData.redondeo)))}</p>
                )}
                {usaEfectivo && recibido > 0 && <p className="text-gray-400">Efectivo recibido: {clp(recibido)}</p>}
                {vuelto > 0  && <p className="text-green-600 font-sans font-medium">Vuelto: {clp(vuelto)}</p>}
              </div>

              <div className="text-center mt-4 text-gray-400 border-t border-dashed border-gray-200 pt-3 font-sans">
                <p>{new Date().toLocaleString('es-CL')}</p>
                <p className="mt-1">{datosNegocio.mensaje}</p>
              </div>
            </div>

            {vuelto > 0 && (
              <div className="mt-4 bg-green-50 border border-green-200 rounded-xl p-4">
                <p className="text-xs font-medium text-green-800 mb-1">Entregar vuelto</p>
                <p className="text-2xl font-bold text-green-700">{clp(vuelto)}</p>
                {desgloseVueltoBilletes.length > 0 && (
                  <p className="text-xs text-green-600 mt-1">
                    {desgloseVueltoBilletes.map(({ denominacion, cantidad }) => `${cantidad}x ${labelDenom(denominacion)}`).join(' + ')}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="px-6 pb-6 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <span>Papel:</span>
                {[58, 80].map(mm => (
                  <button key={mm} onClick={() => cambiarAncho(mm)}
                    className={`px-2 py-0.5 rounded border ${ancho === mm ? 'border-green-500 bg-green-50 text-green-800' : 'border-gray-200'}`}>
                    {mm} mm
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={auto} onChange={e => cambiarAuto(e.target.checked)} className="accent-green-600"/>
                Imprimir siempre al cobrar
              </label>
            </div>
            <button onClick={() => imprimir()}
              className="w-full border border-gray-300 hover:bg-gray-50 text-gray-800 font-medium px-4 py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2">
              <Printer size={16} /> Imprimir ticket
            </button>
            <button onClick={onConfirm} className="w-full bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2">
              <Check size={16} /> Listo — nueva venta
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex justify-between items-center">
          <h2 className="font-semibold text-gray-900">Cobrar venta</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X size={18}/></button>
        </div>
        {!enLinea && (
          <div className="px-6 py-2 bg-orange-50 border-b border-orange-100 text-xs text-orange-800">
            Sin conexión: la venta se guarda en este equipo y se envía sola cuando vuelva internet.
            Solo boleta, con efectivo, tarjeta o transferencia.
          </div>
        )}

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div className="flex gap-2">
            {['boleta','factura'].map(t => (
              <button key={t} onClick={() => (t === 'factura' && !conFactura) ? avisoPro('La factura') : setTipoDoc(t)} disabled={!enLinea && t === 'factura'}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed
                  ${tipoDoc === t ? 'bg-green-50 border-green-500 text-green-800' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                {t === 'boleta' ? <FileText size={15}/> : <Building2 size={15}/>}
                {t === 'boleta' ? 'Boleta' : 'Factura'}
                {t === 'factura' && !conFactura && <span className="text-[10px] font-semibold bg-green-100 text-green-800 px-1.5 py-0.5 rounded">PRO</span>}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <input value={cliNombre} onChange={e => setCliNombre(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"
              placeholder="Nombre cliente (opcional)" />
            {tipoDoc === 'factura' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <input value={cliRut} onChange={e => setCliRut(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"
                    placeholder="RUT empresa *" />
                  <input value={cliGiro} onChange={e => setCliGiro(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"
                    placeholder="Giro *" />
                </div>
                <input value={cliDir} onChange={e => setCliDir(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"
                  placeholder="Dirección" />
              </>
            )}
          </div>

          <div className="bg-gray-50 rounded-xl p-4">
            {resumen?.descuento > 0 && <>
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Subtotal</span><span>{clp(resumen.bruto)}</span>
              </div>
              <div className="flex justify-between text-xs text-amber-700 mb-1">
                <span>Descuentos</span><span>-{clp(resumen.descuento)}</span>
              </div>
            </>}
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Neto</span><span>{clp(neto)}</span>
            </div>
            <div className="flex justify-between text-xs text-gray-500 mb-2">
              <span>IVA 19%</span><span>{clp(iva)}</span>
            </div>
            <div className="flex justify-between text-xl font-bold text-gray-900">
              <span>Total</span><span className="text-green-600">{clp(subtotal)}</span>
            </div>
            {medio === 'efectivo' && redondeoEf !== 0 && (
              <div className="flex justify-between text-sm font-semibold text-gray-800 mt-2 pt-2 border-t border-gray-200">
                <span>A pagar en efectivo <span className="text-xs font-normal text-gray-400">(redondeo {redondeoEf > 0 ? '+' : '-'}{clp(Math.abs(redondeoEf))}, Ley 20.956)</span></span>
                <span>{clp(efectivoACobrar)}</span>
              </div>
            )}
          </div>

          <div>
            <p className="text-xs font-medium text-gray-500 mb-2">Medio de pago</p>
            <div className={`grid ${medios.length === 5 ? 'grid-cols-5' : 'grid-cols-4'} gap-2`}>
              {medios.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => { setMedio(id); limpiarMonto() }}
                  className={`flex flex-col items-center gap-1 py-2 rounded-xl border text-xs font-medium transition-colors
                    ${medio === id ? 'bg-green-50 border-green-500 text-green-800' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                  <Icon size={16}/>{label}
                </button>
              ))}
            </div>
          </div>

          {medio === 'mixto' && (
            <div className="space-y-2">
              <div className={`grid ${conFiado ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-gray-500">Tarjeta</label>
                    <button type="button" onClick={() => setMontoTarjeta(String(Math.max(0, subtotal - ((leerNumero(montoTransf) || 0)) - ((leerNumero(montoFiado) || 0)))))}
                      className="text-xs text-green-700 hover:underline">Resto</button>
                  </div>
                  <input type="number" min="0" value={montoTarjeta} onChange={e => setMontoTarjeta(e.target.value)}
                    onWheel={e => e.currentTarget.blur()}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"
                    placeholder="0" />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-gray-500">Transferencia</label>
                    <button type="button" onClick={() => setMontoTransf(String(Math.max(0, subtotal - ((leerNumero(montoTarjeta) || 0)) - ((leerNumero(montoFiado) || 0)))))}
                      className="text-xs text-green-700 hover:underline">Resto</button>
                  </div>
                  <input type="number" min="0" value={montoTransf} onChange={e => setMontoTransf(e.target.value)}
                    onWheel={e => e.currentTarget.blur()}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"
                    placeholder="0" />
                </div>
                {conFiado && <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-gray-500">Fiado</label>
                    <button type="button" onClick={() => setMontoFiado(String(Math.max(0, subtotal - ((leerNumero(montoTarjeta) || 0)) - ((leerNumero(montoTransf) || 0)))))}
                      className="text-xs text-green-700 hover:underline">Resto</button>
                  </div>
                  <input type="number" min="0" value={montoFiado} onChange={e => setMontoFiado(e.target.value)}
                    onWheel={e => e.currentTarget.blur()}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"
                    placeholder="0" />
                </div>}
              </div>
              {excedeTotal ? (
                <p className="text-xs text-red-600">Tarjeta + transferencia + fiado no pueden superar el total ({clp(subtotal)}).</p>
              ) : (
                <p className="text-sm text-gray-700">Efectivo a cobrar: <span className="font-semibold">{clp(efectivoACobrar)}</span>
                  {redondeoEf !== 0 && <span className="text-xs text-gray-400"> (redondeo {redondeoEf > 0 ? '+' : '-'}{clp(Math.abs(redondeoEf))})</span>}
                </p>
              )}
            </div>
          )}

          {fiado > 0 && (
            <SelectorCliente seleccionado={clienteFiado} onSeleccionar={setClienteFiado} montoFiado={fiado}/>
          )}

          {(medio === 'tarjeta' || medio === 'transferencia') && (
            <div className="rounded-xl p-4 border bg-blue-50 border-blue-200 text-sm text-blue-800">
              Cobrar <span className="font-semibold">{clp(subtotal)}</span> por {medio === 'tarjeta' ? 'tarjeta (débito o crédito)' : 'transferencia'}.
              Confirma el pago antes de emitir.
            </div>
          )}

          {usaEfectivo && <>
          <div>
            <p className="text-xs font-medium text-gray-500 mb-2">Pago con billete</p>
            <div className="flex flex-wrap gap-2">
              {BILLETES_RAPIDOS.map(d => (
                <button key={d} onClick={() => agregarBillete(d)}
                  className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg text-xs font-medium border border-amber-100 hover:border-amber-400 transition-colors">
                  {labelDenom(d)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-500 mb-1">Monto recibido</label>
              <input type="number" value={montoRecibido}
                onChange={e => { setMontoRecibido(e.target.value); setBilletesSelec([]) }}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-green-200"
                placeholder="0" />
            </div>
            <button onClick={limpiarMonto}
              className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
              <X size={14}/> Limpiar
            </button>
          </div>

          {recibido > 0 && (
            <div className={`rounded-xl p-4 border ${vuelto >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
              <p className={`text-xs font-medium mb-1 ${vuelto >= 0 ? 'text-green-800' : 'text-red-700'}`}>
                {vuelto >= 0 ? (vuelto === 0 ? 'Pago exacto' : 'Vuelto a entregar') : 'Falta por cobrar'}
              </p>
              <p className={`text-2xl font-bold ${vuelto >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                {clp(Math.abs(vuelto))}
              </p>
              {vuelto > 0 && desgloseVueltoBilletes.length > 0 && (
                <p className="text-xs text-green-600 mt-1">
                  {desgloseVueltoBilletes.map(({denominacion, cantidad}) => `${cantidad}x ${labelDenom(denominacion)}`).join(' + ')}
                </p>
              )}
            </div>
          )}
          </>}
        </div>

        <div className="px-6 pb-6 flex gap-3">
          <button onClick={onClose}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
            Cancelar
          </button>
          <button onClick={handleEmitir} disabled={!puedeEmitir || loading}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm">
            {loading
              ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>
              : <><FileText size={15}/> Emitir {tipoDoc}</>
            }
          </button>
        </div>
      </div>
    </div>
  )
}