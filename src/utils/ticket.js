// Impresión de tickets en impresora térmica (58 u 80 mm) usando la impresión del navegador.
// Funciona con cualquier impresora instalada en el equipo y con "Guardar como PDF".

const CLAVE_ANCHO = 'chacinpos-ticket-ancho'
const CLAVE_AUTO  = 'chacinpos-ticket-auto'

const leer = (k, def) => { try { return localStorage.getItem(k) ?? def } catch { return def } }
const guardar = (k, v) => { try { localStorage.setItem(k, v) } catch { /* sin almacenamiento */ } }

// La impresora es de cada equipo, así que la preferencia se guarda en este navegador
export const anchoTicket       = () => (leer(CLAVE_ANCHO, '80') === '58' ? 58 : 80)
export const setAnchoTicket    = (mm) => guardar(CLAVE_ANCHO, String(mm))
export const impresionAuto     = () => leer(CLAVE_AUTO, '0') === '1'
export const setImpresionAuto  = (v) => guardar(CLAVE_AUTO, v ? '1' : '0')

const NOMBRE_MEDIO = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia', fiado: 'Fiado (a cuenta)' }
const peso = (n) => '$' + Math.round(Number(n) || 0).toLocaleString('es-CL')
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const unidad = (tipo) => tipo === 'kilo' ? ' kg' : tipo === 'peso' ? ' g' : ''

/**
 * negocio: { nombre, rut, giro, direccion, telefono, mensaje }
 * venta:   { folio, total, neto, iva, subtotal, descuento, recibido, vuelto, created_at, tipo,
 *            cliente_nombre, cliente_rut, cliente_giro, cajero, anulada }
 * items:   [{ nombre, cantidad, tipo, total, descuento, bruto? }]
 * pagos:   [{ medio, monto }]
 */
export function htmlTicket({ negocio = {}, venta = {}, items = [], pagos = [], ancho = anchoTicket(), copia = false }) {
  const fecha = venta.created_at ? new Date(venta.created_at) : new Date()
  const filas = items.map(it => {
    const desc  = Math.round(Number(it.descuento) || 0)
    const total = Math.round(Number(it.total) || 0)
    const bruto = it.bruto != null ? Math.round(Number(it.bruto)) : total + desc
    const cant  = Number(it.cantidad).toLocaleString('es-CL', { maximumFractionDigits: 3 })
    return `
      <div class="item">${esc(it.nombre)}</div>
      <div class="fila"><span>${cant}${unidad(it.tipo)}</span><span>${peso(bruto)}</span></div>
      ${desc > 0 ? `<div class="fila sub"><span>Descuento</span><span>-${peso(desc)}</span></div>` : ''}`
  }).join('')

  const descuento = Math.round(Number(venta.descuento) || 0)
  const vuelto    = Math.round(Number(venta.vuelto) || 0)
  const recibido  = Math.round(Number(venta.recibido) || 0)
  const redondeo  = Math.round(Number(venta.redondeo) || 0)

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Ticket ${esc(venta.folio)}</title>
<style>
  @page { size: ${ancho}mm auto; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 3mm ${ancho === 58 ? 2 : 4}mm; width: ${ancho}mm;
         font-family: 'Courier New', monospace; font-size: ${ancho === 58 ? 10 : 12}px; color: #000; }
  .c { text-align: center; } .b { font-weight: bold; }
  .grande { font-size: 1.35em; } .chico { font-size: .85em; }
  .linea { border-top: 1px dashed #000; margin: 2mm 0; }
  .fila { display: flex; justify-content: space-between; gap: 2mm; }
  .item { margin-top: 1mm; word-break: break-word; }
  .sub { font-size: .9em; padding-left: 2mm; }
  .total { font-size: 1.3em; font-weight: bold; margin-top: 1mm; }
  .aviso { border: 1px solid #000; padding: 1mm; margin-top: 1.5mm; font-size: .85em; }
</style></head><body>
  <div class="c b grande">${esc(negocio.nombre)}</div>
  ${negocio.rut ? `<div class="c">RUT: ${esc(negocio.rut)}</div>` : ''}
  ${negocio.giro ? `<div class="c chico">${esc(negocio.giro)}</div>` : ''}
  ${negocio.direccion ? `<div class="c chico">${esc(negocio.direccion)}</div>` : ''}
  ${negocio.telefono ? `<div class="c chico">Tel: ${esc(negocio.telefono)}</div>` : ''}
  <div class="linea"></div>
  <div class="c b">COMPROBANTE DE VENTA</div>
  <div class="c">N° ${String(venta.folio ?? '').padStart(6, '0')}</div>
  ${venta.provisional ? '<div class="c">SIN CONEXIÓN · PENDIENTE DE ENVIAR</div>' : ''}
  ${copia ? '<div class="c b">*** COPIA ***</div>' : ''}
  ${venta.anulada ? '<div class="c b">*** VENTA ANULADA ***</div>' : ''}
  <div class="c aviso">Documento no válido como boleta o factura ante el SII</div>
  <div class="chico" style="margin-top:1.5mm">${fecha.toLocaleString('es-CL')}</div>
  ${venta.cajero ? `<div class="chico">Atendido por: ${esc(venta.cajero)}</div>` : ''}
  ${venta.tipo === 'factura' && venta.cliente_rut ? `
    <div class="chico">Cliente: ${esc(venta.cliente_nombre)}</div>
    <div class="chico">RUT: ${esc(venta.cliente_rut)} · Giro: ${esc(venta.cliente_giro)}</div>` : ''}
  <div class="linea"></div>
  ${filas}
  <div class="linea"></div>
  ${descuento > 0 ? `
    <div class="fila"><span>Subtotal</span><span>${peso(venta.subtotal ?? Number(venta.total) + descuento)}</span></div>
    <div class="fila"><span>Descuento</span><span>-${peso(descuento)}</span></div>` : ''}
  <div class="fila chico"><span>Neto</span><span>${peso(venta.neto)}</span></div>
  <div class="fila chico"><span>IVA 19%</span><span>${peso(venta.iva)}</span></div>
  <div class="fila total"><span>TOTAL</span><span>${peso(venta.total)}</span></div>
  <div class="linea"></div>
  ${pagos.map(p => `<div class="fila"><span>${NOMBRE_MEDIO[p.medio] || esc(p.medio)}</span><span>${peso(p.monto)}</span></div>`).join('')}
  ${redondeo !== 0 ? `<div class="fila chico"><span>Redondeo efectivo (Ley 20.956)</span><span>${redondeo > 0 ? '+' : '-'}${peso(Math.abs(redondeo))}</span></div>` : ''}
  ${recibido > 0 ? `<div class="fila chico"><span>Efectivo recibido</span><span>${peso(recibido)}</span></div>` : ''}
  ${vuelto > 0 ? `<div class="fila b"><span>Vuelto</span><span>${peso(vuelto)}</span></div>` : ''}
  <div class="linea"></div>
  <div class="c">${esc(negocio.mensaje || 'Gracias por su compra')}</div>
  <div style="height:6mm"></div>
</body></html>`
}

// Imprime en un iframe oculto: no abre ventanas nuevas ni sale de la app
export function imprimirTicket(datos) {
  imprimirHTML(htmlTicket(datos), { ancho: datos.ancho || anchoTicket() })
}

// Ticket de cambio: lo que se compró, SIN precios (para regalos y cambios)
export function htmlTicketCambio({ negocio = {}, venta = {}, items = [], dias = 30, ancho = anchoTicket() }) {
  const fecha = venta.created_at ? new Date(venta.created_at) : new Date()
  const hasta = new Date(fecha.getTime() + dias * 86400000)
  const filas = items.map(it => {
    const cant = Number(it.cantidad)
    const c = it.tipo === 'unidad' || !it.tipo ? `${cant} x ` : `${cant.toLocaleString('es-CL')}${unidad(it.tipo)} `
    return `<div class="item">${esc(c)}${esc(it.nombre)}</div>`
  }).join('')
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Ticket de cambio</title><style>
  @page { size: ${ancho}mm auto; margin: 0; }
  body { margin: 0; padding: 3mm ${ancho === 58 ? 2 : 4}mm; width: ${ancho}mm; box-sizing: border-box;
         font-family: 'Courier New', monospace; font-size: ${ancho === 58 ? 10 : 12}px; color: #000; }
  .c { text-align: center; } .b { font-weight: bold; } .grande { font-size: 1.3em; } .chico { font-size: .85em; }
  .linea { border-top: 1px dashed #000; margin: 2mm 0; } .item { margin-top: 1mm; word-break: break-word; }
  .aviso { border: 1px solid #000; padding: 1mm; margin-top: 1.5mm; font-size: .85em; }
</style></head><body>
  <div class="c b grande">${esc(negocio.nombre)}</div>
  ${negocio.direccion ? `<div class="c chico">${esc(negocio.direccion)}</div>` : ''}
  ${negocio.telefono ? `<div class="c chico">Tel: ${esc(negocio.telefono)}</div>` : ''}
  <div class="linea"></div>
  <div class="c b grande">TICKET DE CAMBIO</div>
  <div class="c">Venta N° ${String(venta.folio ?? '').padStart(6, '0')}</div>
  <div class="c chico">${fecha.toLocaleString('es-CL')}</div>
  <div class="linea"></div>
  ${filas}
  <div class="linea"></div>
  <div class="c aviso">Válido para cambio hasta el <b>${hasta.toLocaleDateString('es-CL')}</b>.<br>Presenta este ticket con el producto sin uso.</div>
  <div style="height:6mm"></div>
</body></html>`
}
export function imprimirTicketCambio(datos) {
  imprimirHTML(htmlTicketCambio(datos), { ancho: datos.ancho || anchoTicket() })
}

// Imprime cualquier HTML en un iframe oculto.
// ancho (mm): papel de ticket, con el alto exacto del contenido. Sin ancho: hoja normal (cotizaciones).
export function imprimirHTML(html, { ancho = null } = {}) {
  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
  document.body.appendChild(iframe)
  const doc = iframe.contentWindow.document
  doc.open()
  doc.write(html)
  doc.close()
  const lanzar = () => {
    try {
      if (ancho) {
        // Alto exacto del ticket: así "Guardar como PDF" no usa hoja carta
        const alto = Math.ceil(doc.body.scrollHeight * 25.4 / 96) + 2   // px → mm
        const estilo = doc.createElement('style')
        estilo.textContent = `@page { size: ${ancho}mm ${alto}mm; margin: 0; }`
        doc.head.appendChild(estilo)
      }
      iframe.contentWindow.focus()
      iframe.contentWindow.print()
    } finally {
      setTimeout(() => iframe.remove(), 60000)
    }
  }
  // Espera a que el contenido esté listo antes de imprimir
  if (doc.readyState === 'complete') setTimeout(lanzar, 100)
  else iframe.onload = () => setTimeout(lanzar, 100)
}
