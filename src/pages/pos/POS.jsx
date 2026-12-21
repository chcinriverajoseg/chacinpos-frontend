import { useState, useEffect, useRef, useMemo } from 'react'
import { Search, Plus, Minus, Trash2, CreditCard, X, ShoppingCart, Barcode, Tag, FileText, Sparkles } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { clp, calcIVA, calcNeto, precioLabel, estadoStock, resumenCarro, textoDescuento, leerNumero } from '../../utils/formato'
import ModalCobro from './ModalCobro'
import ModalDescuento from './ModalDescuento'
import ModalCotizacion from './ModalCotizacion'
import api from '../../api/axios'
import { promosDe, textoPromo } from '../../utils/promos'
import { getProductos } from '../../api/productos'
import { getConfiguracion } from '../../api/config'
import { leerConfigBalanza, leerEtiqueta, buscarPorPLU, cantidadEtiqueta } from '../../utils/balanza'
import { usePlan } from '../../utils/plan'
import { guardarCatalogo, leerCatalogo } from '../../utils/offline'

export default function POS() {
  const [verPedido, setVerPedido] = useState(false)   // celular: pedido abierto a pantalla completa
  const { incluye } = usePlan()
  const { carro, agregarProducto, cambiarCantidad, eliminarDelCarro, limpiarCarro, cajaAbierta,
          setDescuentoItem, descuentoTotal, setDescuentoTotal,
          listaPrecio, setListaPrecio, promos, setPromos, cotizacionId } = useStore()
  const [listas, setListas] = useState([])
  const [modalCotiz, setModalCotiz] = useState(false)
  const [productos, setProductos] = useState([])
  const [cargando, setCargando]   = useState(true)
  const [busqueda, setBusqueda]   = useState('')
  const [categoria, setCategoria] = useState('Todos')
  const [modalCobro, setModalCobro] = useState(false)
  const [editDesc, setEditDesc]     = useState(null)   // null · 'total' · id del producto
  const [cfgBalanza, setCfgBalanza] = useState(leerConfigBalanza())
  const [aviso, setAviso]           = useState(null)   // { tipo: 'ok' | 'error', texto }
  const buscador = useRef(null)
  const avisoTimer = useRef(null)

  const mostrarAviso = (tipo, texto) => {
    setAviso({ tipo, texto })
    clearTimeout(avisoTimer.current)
    avisoTimer.current = setTimeout(() => setAviso(null), tipo === 'error' ? 4000 : 2500)
  }

  useEffect(() => {
    // Los productos se guardan en el equipo para poder vender si se corta internet
    const negocioId = useStore.getState().user?.negocio_id
    getProductos()
      .then(res => {
        setProductos(res.data.productos)
        guardarCatalogo(negocioId, res.data.productos)
      })
      .catch(err => {
        console.error('Error cargando productos:', err)
        const guardado = leerCatalogo(negocioId)
        if (guardado?.productos?.length) {
          setProductos(guardado.productos)
          mostrarAviso('error', 'Sin conexión: usando los productos guardados en este equipo')
        }
      })
      .finally(() => setCargando(false))
    getConfiguracion()
      .then(res => setCfgBalanza(leerConfigBalanza(res.data.configuracion || {})))
      .catch(() => {})
    // Listas de precios y promociones (plan Pro). Se guardan en el equipo para vender sin internet.
    const guardarLocal = (k, v) => { try { localStorage.setItem(`chacinpos-${k}-${negocioId}`, JSON.stringify(v)) } catch { /* lleno */ } }
    const leerLocal = (k) => { try { return JSON.parse(localStorage.getItem(`chacinpos-${k}-${negocioId}`) || '[]') } catch { return [] } }
    api.get('/listas/pos').then(r => { setListas(r.data.listas); guardarLocal('listas', r.data.listas) }).catch(() => setListas(leerLocal('listas')))
    api.get('/promociones/pos').then(r => { setPromos(r.data.promociones); guardarLocal('promos', r.data.promociones) }).catch(() => setPromos(leerLocal('promos')))
  }, [])

  // Precio del producto en la lista elegida (para mostrar en la tarjeta)
  const precioDe = (p) => {
    const v = listaPrecio?.precios?.[p.id] ?? listaPrecio?.precios?.[String(p.id)]
    return v === undefined || v === null ? p.precio : Number(v)
  }

  const fmtCant = (prod, cant) => prod.tipo === 'kilo'
    ? `${cant.toLocaleString('es-CL', { maximumFractionDigits: 3 })} kg`
    : prod.tipo === 'peso' ? `${cant.toLocaleString('es-CL')} g` : `${cant} ud${cant === 1 ? '' : 's'}`

  // Enter en el buscador = escaneo (los lectores de código de barras escriben el código y presionan Enter)
  const procesarCodigo = () => {
    const codigo = busqueda.trim()
    if (!codigo) return
    const activos = productos.filter(p => p.activo)

    // 1) Etiqueta de balanza
    const etiqueta = leerEtiqueta(codigo, cfgBalanza)
    if (etiqueta && incluye('balanza')) {
      if (!etiqueta.valido) return mostrarAviso('error', 'Etiqueta mal leída. Vuelve a escanearla.')
      const prod = buscarPorPLU(activos, etiqueta.plu)
      if (!prod) return mostrarAviso('error', `No hay producto con código ${Number(etiqueta.plu)}. Revisa el código en Inventario.`)
      const cant = cantidadEtiqueta(prod, etiqueta.valor, cfgBalanza)
      if (!cant || cant <= 0) return mostrarAviso('error', 'La etiqueta no trae un peso válido')
      agregarProducto(prod, cant)
      setBusqueda('')
      return mostrarAviso('ok', `${prod.nombre}: ${fmtCant(prod, cant)}`)
    }

    // 2) Código exacto (código de barras del producto)
    const exacto = activos.find(p => String(p.codigo || '').toLowerCase() === codigo.toLowerCase())
    if (exacto) {
      setBusqueda('')
      if (exacto.tipo === 'unidad') {
        agregarProducto(exacto, 1)
        return mostrarAviso('ok', `${exacto.nombre}: 1 ud`)
      }
      return handleAgregar(exacto)
    }

    // Etiqueta de balanza en un plan que no las incluye
    if (etiqueta) return mostrarAviso('error', 'Leer etiquetas de balanza es parte del plan Pro.')

    // 3) Si la búsqueda deja un solo producto, se agrega ese
    if (prodsFiltrados.length === 1) {
      setBusqueda('')
      return handleAgregar(prodsFiltrados[0])
    }
    if (/^\d{8,}$/.test(codigo)) mostrarAviso('error', `Código ${codigo} no encontrado`)
  }

  // Categorías: las que de verdad usan los productos del negocio (no una lista fija)
  const categorias = useMemo(() => {
    const usadas = [...new Set(productos.filter(p => p.activo && p.categoria).map(p => p.categoria))]
    return ['Todos', ...usadas.sort((a, b) => a.localeCompare(b, 'es'))]
  }, [productos])

  const prodsFiltrados = productos.filter(p => {
    if (!p.activo) return false
    const matchCat  = categoria === 'Todos' || p.categoria === categoria
    const matchBusc = p.nombre.toLowerCase().includes(busqueda.toLowerCase()) || String(p.codigo || '').includes(busqueda)
    return matchCat && matchBusc
  })

  const resumen  = resumenCarro(carro, descuentoTotal, promos)
  const subtotal = resumen.total            // lo que se cobra, con descuentos
  const iva      = calcIVA(subtotal)
  const neto     = calcNeto(subtotal)
  const lineaDe  = (id) => resumen.lineas.find(l => l.id === id)
  const itemDesc = editDesc && editDesc !== 'total' ? carro.find(i => i.id === editDesc) : null

  const handleAgregar = (prod) => {
    if (prod.stock === 0) return
    if (prod.tipo === 'kilo' || prod.tipo === 'peso') {
      const label  = prod.tipo === 'kilo' ? 'kg' : 'gramos'
      const defVal = prod.tipo === 'kilo' ? '0.5' : '250'
      const texto  = prompt(`Cantidad en ${label} para "${prod.nombre}" (puedes usar coma: 0,5):`, defVal)
      if (texto === null) return                       // canceló
      const cant   = leerNumero(texto, { cantidad: true })
      if (!(cant > 0)) {
        mostrarAviso('error', `"${texto}" no es una cantidad válida`)
        return
      }
      agregarProducto(prod, cant)
    } else {
      agregarProducto(prod, 1)
    }
  }

  if (cargando) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full animate-spin"/>
    </div>
  )

  return (
    <div className="flex flex-col md:flex-row h-full">
      <div className="flex-1 flex flex-col p-3 md:p-4 gap-3 overflow-hidden min-h-0">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" value={busqueda} onChange={e => setBusqueda(e.target.value)}
              ref={buscador}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); procesarCodigo() } }}
              placeholder="Buscar o escanear código / etiqueta de balanza..."
              className="w-full px-3 py-2 pl-9 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200 focus:border-green-400"
              autoFocus />
          </div>
          <button onClick={() => { setBusqueda(''); buscador.current?.focus() }} title="Escanear: apunta el lector al código"
            className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
            <Barcode size={18} />
          </button>
        </div>
        {aviso && (
          <div className={`-mt-1 px-3 py-2 rounded-lg text-sm font-medium ${aviso.tipo === 'ok' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>
            {aviso.tipo === 'ok' ? '✓ Agregado: ' : '⚠ '}{aviso.texto}
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto pb-1 flex-shrink-0">
          {categorias.map(cat => (
            <button key={cat} onClick={() => setCategoria(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0
                ${categoria === cat ? 'bg-green-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-green-300 hover:text-green-700'}`}>
              {cat}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
            {prodsFiltrados.map(prod => {
              const estado = estadoStock(prod)
              return (
                <button key={prod.id} onClick={() => handleAgregar(prod)}
                  disabled={estado === 'sin-stock'}
                  className={`bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-left transition-all hover:shadow-md hover:border-green-200 active:scale-95 ${estado === 'sin-stock' ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                  <div className="text-3xl mb-2">{prod.emoji}</div>
                  <p className="text-xs font-medium text-gray-900 leading-tight line-clamp-2 mb-1">{prod.nombre}</p>
                  <p className="text-sm font-semibold text-green-600">
                    {precioLabel({ ...prod, precio: precioDe(prod) })}
                    {listaPrecio && precioDe(prod) !== prod.precio && <span className="ml-1 text-[10px] font-normal text-gray-400 line-through">{clp(prod.precio)}</span>}
                  </p>
                  {promosDe(promos, prod.id).length > 0 && (
                    <span className="inline-flex items-center gap-0.5 mt-1 text-[10px] font-semibold bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded">
                      <Sparkles size={10}/>{textoPromo(promosDe(promos, prod.id)[0])}
                    </span>
                  )}
                  <div className="mt-1.5">
                    {estado === 'sin-stock' && <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-medium">Sin stock</span>}
                    {estado === 'bajo'      && <span className="text-xs bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full font-medium">{prod.stock} disp.</span>}
                    {estado === 'ok'        && <span className="text-xs text-gray-300">{prod.stock} disp.</span>}
                  </div>
                </button>
              )
            })}
          </div>
          {prodsFiltrados.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <Search size={32} className="mb-3 opacity-40" />
              <p className="text-sm">No se encontraron productos</p>
            </div>
          )}
        </div>
      </div>

      {/* Celular: barra de abajo con el total; el pedido se abre a pantalla completa */}
      {!verPedido && (
        <button onClick={() => setVerPedido(true)}
          className="md:hidden flex items-center justify-between gap-3 px-4 py-3 bg-green-600 text-white font-semibold">
          <span className="flex items-center gap-2"><ShoppingCart size={18}/> Ver pedido ({carro.length})</span>
          <span>{clp(subtotal)}</span>
        </button>
      )}

      <div className={`md:w-80 flex-col bg-white border-l border-gray-100 flex-shrink-0 md:static md:flex
        ${verPedido ? 'flex fixed inset-0 z-30' : 'hidden'}`}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <button onClick={() => setVerPedido(false)} className="md:hidden text-sm text-green-700 font-medium mr-1">← Productos</button>
            <ShoppingCart size={16} className="text-green-600" />
            <span className="text-sm font-semibold text-gray-900">Pedido</span>
            {carro.length > 0 && (
              <span className="bg-green-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                {carro.length}
              </span>
            )}
          </div>
          {carro.length > 0 && (
            <button onClick={limpiarCarro} className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1">
              <Trash2 size={12} /> Vaciar
            </button>
          )}
        </div>

        {(listas.length > 0 || cotizacionId) && (
          <div className="px-3 pt-2 space-y-2">
            {cotizacionId && <p className="text-xs bg-blue-50 text-blue-800 rounded-lg px-2.5 py-1.5">Cobrando una cotización: al cobrar queda como vendida.</p>}
            {listas.length > 0 && (
              <label className="flex items-center gap-2 text-xs text-gray-600">
                <span className="flex-shrink-0">Precios:</span>
                <select value={listaPrecio?.id || ''} onChange={e => setListaPrecio(listas.find(l => String(l.id) === e.target.value) || null)}
                  className={`flex-1 border rounded-lg px-2 py-1.5 text-xs bg-white ${listaPrecio ? 'border-green-400 text-green-800 font-medium' : 'border-gray-200'}`}>
                  <option value="">Precio normal</option>
                  {listas.map(l => <option key={l.id} value={l.id}>{l.nombre}</option>)}
                </select>
              </label>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-3 py-2">
          {carro.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-300">
              <ShoppingCart size={40} className="mb-3 opacity-40" />
              <p className="text-sm">El pedido está vacío</p>
              <p className="text-xs mt-1">Toca un producto para agregar</p>
            </div>
          ) : (
            <div className="space-y-2">
              {carro.map(item => (
                <div key={item.id} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                  <span className="text-xl flex-shrink-0">{item.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-900 truncate">{item.nombre}</p>
                    <p className="text-xs text-gray-400">{clp(item.precio)}{item.tipo==='kilo'?'/kg':item.tipo==='peso'?'/100g':' c/u'}</p>
                    {lineaDe(item.id)?.promo > 0 && (
                      <p className="text-[10px] font-medium text-purple-700 flex items-center gap-0.5"><Sparkles size={10}/>{lineaDe(item.id).promoTexto} −{clp(lineaDe(item.id).promo)}</p>
                    )}
                  </div>
                  {item.tipo === 'unidad' ? (
                    <div className="flex items-center gap-1">
                      <button onClick={() => cambiarCantidad(item.id, item.cantidad - 1)}
                        className="w-6 h-6 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-100 text-gray-600">
                        <Minus size={11} />
                      </button>
                      <span className="text-xs font-semibold w-5 text-center">{item.cantidad}</span>
                      <button onClick={() => cambiarCantidad(item.id, item.cantidad + 1)}
                        className="w-6 h-6 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-100 text-gray-600">
                        <Plus size={11} />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-500">{item.cantidad}{item.tipo==='kilo'?'kg':'g'}</span>
                  )}
                  <div className="text-right flex-shrink-0">
                    {lineaDe(item.id)?.descuento > 0 && (
                      <p className="text-[10px] text-gray-400 line-through">{clp(lineaDe(item.id).bruto)}</p>
                    )}
                    <p className="text-xs font-semibold text-gray-900">{clp(lineaDe(item.id)?.neto ?? 0)}</p>
                    <div className="flex items-center justify-end gap-1.5 mt-0.5">
                      <button onClick={() => setEditDesc(item.id)} title="Descuento"
                        className={`flex items-center gap-0.5 text-[10px] font-medium rounded px-1
                          ${item.descuento ? 'bg-amber-100 text-amber-700' : 'text-gray-400 hover:text-amber-600'}`}>
                        <Tag size={11}/>{textoDescuento(item.descuento)}
                      </button>
                      <button onClick={() => eliminarDelCarro(item.id)} className="text-red-400 hover:text-red-600">
                        <X size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-gray-100 px-4 py-3">
          <div className="space-y-1.5 mb-3">
            {resumen.descuento > 0 && <>
              <div className="flex justify-between text-xs text-gray-500">
                <span>Subtotal</span><span>{clp(resumen.bruto)}</span>
              </div>
              {resumen.descLineas > 0 && (
                <div className="flex justify-between text-xs text-amber-700">
                  <span>Promociones y descuentos</span><span>-{clp(resumen.descLineas)}</span>
                </div>
              )}
            </>}
            {carro.length > 0 && (
              <button onClick={() => setEditDesc('total')}
                className={`w-full flex justify-between items-center text-xs rounded-md px-1.5 py-1 -mx-1.5
                  ${descuentoTotal ? 'text-amber-700 bg-amber-50' : 'text-gray-400 hover:text-amber-700 hover:bg-amber-50'}`}>
                <span className="flex items-center gap-1"><Tag size={11}/>
                  {descuentoTotal ? `Descuento general ${textoDescuento(descuentoTotal)}` : 'Agregar descuento general'}
                </span>
                {resumen.descGeneral > 0 && <span>-{clp(resumen.descGeneral)}</span>}
              </button>
            )}
            <div className="flex justify-between text-xs text-gray-500">
              <span>Neto</span><span>{clp(neto)}</span>
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>IVA 19%</span><span>{clp(iva)}</span>
            </div>
            <div className="flex justify-between text-sm font-semibold text-gray-900 pt-1.5 border-t border-gray-100">
              <span>Total</span><span className="text-green-600">{clp(subtotal)}</span>
            </div>
          </div>
          {!cajaAbierta && (
            <p className="text-xs text-red-500 mb-2 text-center">⚠ Debes abrir la caja primero</p>
          )}
          {incluye('cotizaciones') && carro.length > 0 && !cotizacionId && (
            <button onClick={() => setModalCotiz(true)}
              className="w-full mb-2 border border-gray-200 text-gray-700 hover:bg-gray-50 font-medium px-4 py-2 rounded-lg text-sm flex items-center justify-center gap-2">
              <FileText size={15}/> Guardar como cotización
            </button>
          )}
          <button onClick={() => setModalCobro(true)} disabled={carro.length === 0 || !cajaAbierta}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm">
            <CreditCard size={16} />
            Cobrar {carro.length > 0 && clp(subtotal)}
          </button>
        </div>
      </div>

      {editDesc === 'total' && (
        <ModalDescuento titulo="Descuento a toda la venta"
          base={resumen.bruto - resumen.descLineas} actual={descuentoTotal}
          onAplicar={d => { setDescuentoTotal(d); setEditDesc(null) }}
          onClose={() => setEditDesc(null)} />
      )}
      {itemDesc && (
        <ModalDescuento titulo={itemDesc.nombre}
          base={lineaDe(itemDesc.id)?.bruto ?? 0} actual={itemDesc.descuento}
          onAplicar={d => { setDescuentoItem(itemDesc.id, d); setEditDesc(null) }}
          onClose={() => setEditDesc(null)} />
      )}

      {modalCotiz && (
        <ModalCotizacion carro={carro} descuentoTotal={descuentoTotal} listaPrecio={listaPrecio}
          onClose={() => setModalCotiz(false)}
          onGuardada={(vaciar) => { setModalCotiz(false); if (vaciar) { limpiarCarro(); setVerPedido(false) } }}/>
      )}

      {modalCobro && (
        <ModalCobro carro={carro} subtotal={subtotal} descuentoTotal={descuentoTotal} resumen={resumen}
          onClose={() => setModalCobro(false)}
          onConfirm={() => { setModalCobro(false); limpiarCarro(); setVerPedido(false) }} />
      )}
    </div>
  )
}