import { mejorPromo, textoPromo } from './promos'

// Lee un número escrito como en Chile: "0,5" o "0.5" → 0.5 · "1.250" (miles) → 1250 · "1.250,5" → 1250.5
// Para cantidades (kilos) usa { cantidad: true }: ahí "1.250" significa 1,25 kg, no mil kilos.
export const leerNumero = (texto, { cantidad = false } = {}) => {
  if (typeof texto === 'number') return texto
  let t = String(texto ?? '').trim().replace(/\s/g, '').replace(/\$/g, '')
  if (!t) return NaN
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')          // la coma es el decimal
  else if (!cantidad && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')   // montos: 1.250 → miles
  const n = Number(t)
  return Number.isFinite(n) ? n : NaN
}

export const clp = (n) => '$' + Math.round(n).toLocaleString('es-CL')
export const clpNum = (n) => Math.round(n).toLocaleString('es-CL')
export const calcIVA = (total) => Math.round(total * 19 / 119)
export const calcNeto = (total) => total - calcIVA(total)

const DENOMINACIONES = [50000, 20000, 10000, 5000, 2000, 1000, 500, 100, 50, 10]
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

// Ley 20.956: el pago en efectivo se redondea a la decena (1–5 baja, 6–9 sube).
// El total de la boleta no cambia; solo lo que se recibe en efectivo. (Mismo cálculo que el servidor.)
export const redondearEfectivo = (monto) => {
  const m = Math.round(monto)
  const resto = m % 10
  return resto <= 5 ? m - resto : m + (10 - resto)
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

// Totales del carro con promociones automáticas, descuentos por producto y descuento general.
// Igual que el servidor: primero la promoción, y el descuento manual sobre lo que queda.
export const resumenCarro = (carro, descuentoTotal, promos = []) => {
  const lineas = carro.map(i => {
    const bruto = totalItem(i)
    const { promo, descuento: descPromo } = mejorPromo(promos, i)
    const descuento = descPromo + montoDescuento(bruto - descPromo, i.descuento)
    return { ...i, bruto, descuento, promo: descPromo, promoTexto: promo ? textoPromo(promo) : '', neto: bruto - descuento }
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