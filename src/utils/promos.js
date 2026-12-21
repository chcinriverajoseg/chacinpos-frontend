// Promociones automáticas en el navegador. Es el MISMO cálculo que hace el servidor
// (backend: src/utils/promociones.js); el servidor es el que manda al registrar la venta.
//  nxm       lleva N paga M (solo por unidad)
//  segunda   X% de descuento en la 2ª unidad (solo por unidad)
//  cantidad  desde una cantidad mínima, precio especial

const totalLinea = (tipo, precio, cantidad) =>
  tipo === 'peso' ? Math.round(precio * (cantidad / 100)) : Math.round(precio * cantidad)

export function descuentoPromo(promo, { tipo, precio, cantidad }) {
  if (!promo) return 0
  const bruto = totalLinea(tipo, precio, cantidad)
  if (promo.tipo === 'nxm') {
    const n = Number(promo.n), m = Number(promo.m)
    if (tipo !== 'unidad' || !(n > m && m >= 1)) return 0
    return Math.min(bruto, Math.round(Math.floor(cantidad / n) * (n - m) * precio))
  }
  if (promo.tipo === 'segunda') {
    const pct = Number(promo.porcentaje)
    if (tipo !== 'unidad' || !(pct > 0)) return 0
    return Math.min(bruto, Math.round(Math.floor(cantidad / 2) * precio * Math.min(pct, 100) / 100))
  }
  if (promo.tipo === 'cantidad') {
    const min = Number(promo.cantidad_min)
    if (!(min > 0) || cantidad + 1e-9 < min) return 0
    return Math.max(0, bruto - totalLinea(tipo, Number(promo.precio), cantidad))
  }
  return 0
}

// La mejor promoción de un producto para esta cantidad → { promo, descuento }
export function mejorPromo(promos = [], item) {
  let mejor = { promo: null, descuento: 0 }
  for (const p of promos) {
    if (String(p.producto_id) !== String(item.id)) continue
    const d = descuentoPromo(p, item)
    if (d > mejor.descuento) mejor = { promo: p, descuento: d }
  }
  return mejor
}

export function textoPromo(p) {
  if (!p) return ''
  if (p.tipo === 'nxm') return `${p.n}x${p.m}`
  if (p.tipo === 'segunda') return `2ª unidad -${Number(p.porcentaje)}%`
  return `Desde ${Number(p.cantidad_min).toLocaleString('es-CL')}: $${Number(p.precio).toLocaleString('es-CL')}`
}

// Promociones de un producto (para mostrar una etiqueta en la tarjeta)
export const promosDe = (promos = [], productoId) => promos.filter(p => String(p.producto_id) === String(productoId))
