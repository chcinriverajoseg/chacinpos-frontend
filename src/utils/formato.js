export const clp = (n) => '$' + Math.round(n).toLocaleString('es-CL')
export const clpNum = (n) => Math.round(n).toLocaleString('es-CL')
export const calcIVA = (total) => Math.round(total * 19 / 119)
export const calcNeto = (total) => total - calcIVA(total)

const DENOMINACIONES = [50000, 20000, 10000, 5000, 2000, 1000, 500, 100]
export const desgloseVuelto = (monto) => {
  let resto = Math.round(monto)
  const resultado = []
  DENOMINACIONES.forEach(d => {
    if (resto >= d) {
      const cantidad = Math.floor(resto / d)
      resultado.push({ denominacion: d, cantidad })
      resto -= d * cantidad
    }
  })
  return resultado
}

export const labelDenom = (d) => {
  if (d >= 1000) return `$${(d/1000).toFixed(0)}.000`
  return `$${d}`
}

export const precioLabel = (producto) => {
  if (producto.tipo === 'kilo') return `${clp(producto.precio)}/kg`
  if (producto.tipo === 'peso') return `${clp(producto.precio)}/100g`
  return clp(producto.precio)
}

// Total de la línea SIN descuento (el servidor hace el mismo cálculo)
export const totalItem = (item) => {
  if (item.tipo === 'peso') return Math.round(item.precio * (item.cantidad / 100))
  return Math.round(item.precio * item.cantidad)
}

export const subtotalCarro = (carro) => carro.reduce((s, i) => s + totalItem(i), 0)

// ── Descuentos ── { tipo: 'porcentaje' | 'monto', valor }
export const montoDescuento = (base, desc) => {
  const valor = Number(desc?.valor) || 0
  if (!desc || valor <= 0 || base <= 0) return 0
  if (desc.tipo === 'porcentaje') return Math.min(base, Math.round(base * Math.min(valor, 100) / 100))
  return Math.min(base, Math.round(valor))
}

export const textoDescuento = (desc) =>
  !desc || !(Number(desc.valor) > 0) ? '' : desc.tipo === 'porcentaje' ? `-${desc.valor}%` : `-${clp(desc.valor)}`

// Totales del carro con descuentos por producto y descuento general
export const resumenCarro = (carro, descuentoTotal) => {
  const lineas = carro.map(i => {
    const bruto = totalItem(i)
    const descuento = montoDescuento(bruto, i.descuento)
    return { ...i, bruto, descuento, neto: bruto - descuento }
  })
  const bruto       = lineas.reduce((s, l) => s + l.bruto, 0)
  const descLineas  = lineas.reduce((s, l) => s + l.descuento, 0)
  const base        = bruto - descLineas
  const descGeneral = montoDescuento(base, descuentoTotal)
  return { lineas, bruto, descLineas, descGeneral, descuento: descLineas + descGeneral, total: base - descGeneral }
}

// Estado del stock de un producto. Acepta stock_min (backend) o stockMin.
export const estadoStock = (producto) => {
  const stock = Number(producto.stock) || 0
  const min   = Number(producto.stock_min ?? producto.stockMin ?? 0)
  if (stock <= 0)   return 'sin-stock'
  if (stock <= min) return 'bajo'
  return 'ok'
}

// Cuenta productos activos con stock bajo o sin stock
export const contarAlertasStock = (productos = []) => {
  const activos = productos.filter(p => p.activo !== false)
  return {
    bajos:    activos.filter(p => estadoStock(p) === 'bajo').length,
    sinStock: activos.filter(p => estadoStock(p) === 'sin-stock').length,
  }
}

export const fechaCorta = (iso) =>
  new Date(iso).toLocaleDateString('es-CL', { day:'2-digit', month:'2-digit', year:'numeric' })

export const fechaHora = (iso) =>
  new Date(iso).toLocaleString('es-CL', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' })