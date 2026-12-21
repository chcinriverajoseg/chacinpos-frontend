// Cotización en hoja carta/A4 para imprimir o "Guardar como PDF" y enviar al cliente
import { imprimirHTML } from './ticket'

const peso = (n) => '$' + Math.round(Number(n) || 0).toLocaleString('es-CL')
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const cantidad = (it) => {
  const n = Number(it.cantidad).toLocaleString('es-CL', { maximumFractionDigits: 3 })
  return it.tipo === 'kilo' ? `${n} kg` : it.tipo === 'peso' ? `${n} g` : n
}
const precioUnit = (it) => `${peso(it.precio)}${it.tipo === 'kilo' ? '/kg' : it.tipo === 'peso' ? '/100 g' : ''}`
const fecha = (d) => new Date(String(d).length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('es-CL')

export function htmlCotizacion({ negocio = {}, cot }) {
  const items = Array.isArray(cot.items) ? cot.items : []
  const filas = items.map(it => `
    <tr>
      <td>${esc(it.nombre)}${it.promo_texto ? `<div class="nota">Promoción ${esc(it.promo_texto)}</div>` : ''}</td>
      <td class="d">${esc(cantidad(it))}</td>
      <td class="d">${precioUnit(it)}</td>
      <td class="d">${Number(it.descuento) > 0 ? '-' + peso(it.descuento) : ''}</td>
      <td class="d b">${peso(it.total)}</td>
    </tr>`).join('')
  const cliente = [
    cot.cliente_nombre && `<b>${esc(cot.cliente_nombre)}</b>`,
    cot.cliente_rut && `RUT ${esc(cot.cliente_rut)}`,
    cot.cliente_giro && esc(cot.cliente_giro),
    [cot.cliente_direccion, cot.cliente_comuna].filter(Boolean).map(esc).join(', '),
    [cot.cliente_email, cot.cliente_telefono].filter(Boolean).map(esc).join(' · '),
  ].filter(Boolean).join('<br>')

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Cotización N°${cot.numero}</title><style>
  @page { size: letter; margin: 16mm 14mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 12px; margin: 0; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #16a34a; padding-bottom: 10px; }
  .neg { font-size: 18px; font-weight: bold; } .gris { color: #555; line-height: 1.5; }
  .caja { border: 1px solid #16a34a; border-radius: 6px; padding: 8px 14px; text-align: center; }
  .caja .t { color: #16a34a; font-weight: bold; font-size: 14px; letter-spacing: .5px; } .caja .n { font-size: 20px; font-weight: bold; }
  .bloques { display: flex; gap: 24px; margin: 16px 0; } .bloques > div { flex: 1; }
  h4 { margin: 0 0 4px; font-size: 11px; text-transform: uppercase; color: #16a34a; letter-spacing: .5px; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th { background: #f0fdf4; text-align: left; padding: 7px 8px; font-size: 11px; color: #166534; border-bottom: 1px solid #bbf7d0; }
  td { padding: 7px 8px; border-bottom: 1px solid #eee; vertical-align: top; }
  .d { text-align: right; white-space: nowrap; } .b { font-weight: bold; }
  .nota { color: #16a34a; font-size: 10px; margin-top: 2px; }
  .tot { margin-left: auto; width: 260px; margin-top: 12px; }
  .tot div { display: flex; justify-content: space-between; padding: 3px 0; }
  .tot .final { border-top: 2px solid #111; margin-top: 4px; padding-top: 6px; font-size: 16px; font-weight: bold; }
  .pie { margin-top: 26px; color: #555; font-size: 11px; border-top: 1px solid #eee; padding-top: 10px; }
</style></head><body>
  <div class="top">
    <div>
      <div class="neg">${esc(negocio.nombre)}</div>
      <div class="gris">
        ${negocio.rut ? `RUT ${esc(negocio.rut)}<br>` : ''}${negocio.giro ? `${esc(negocio.giro)}<br>` : ''}
        ${negocio.direccion ? `${esc(negocio.direccion)}<br>` : ''}
        ${[negocio.telefono, negocio.email].filter(Boolean).map(esc).join(' · ')}
      </div>
    </div>
    <div class="caja"><div class="t">COTIZACIÓN</div><div class="n">N° ${cot.numero}</div></div>
  </div>
  <div class="bloques">
    <div><h4>Cliente</h4><div class="gris">${cliente || 'Sin datos del cliente'}</div></div>
    <div><h4>Fechas</h4><div class="gris">Emitida: ${fecha(cot.created_at)}<br>Válida hasta: <b>${fecha(cot.vence)}</b> (${cot.validez_dias} días)</div></div>
  </div>
  <table>
    <thead><tr><th>Producto</th><th class="d">Cantidad</th><th class="d">Precio</th><th class="d">Descuento</th><th class="d">Total</th></tr></thead>
    <tbody>${filas}</tbody>
  </table>
  <div class="tot">
    ${Number(cot.descuento) > 0 ? `<div><span>Subtotal</span><span>${peso(cot.subtotal)}</span></div>
    <div><span>Descuentos</span><span>-${peso(cot.descuento)}</span></div>` : ''}
    <div><span>Neto</span><span>${peso(cot.neto)}</span></div>
    <div><span>IVA 19%</span><span>${peso(cot.iva)}</span></div>
    <div class="final"><span>TOTAL</span><span>${peso(cot.total)}</span></div>
  </div>
  ${cot.notas ? `<div class="pie"><h4>Observaciones</h4>${esc(cot.notas)}</div>` : ''}
  <div class="pie">Precios en pesos chilenos, IVA incluido. Cotización válida hasta la fecha indicada y sujeta a disponibilidad de stock.</div>
</body></html>`
}

export const imprimirCotizacion = (datos) => imprimirHTML(htmlCotizacion(datos))
