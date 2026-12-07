// Etiquetas de balanza (EAN-13 de "peso variable"), el formato que usan las balanzas
// etiquetadoras en Chile (Digi, CAS, Systel, Dibal...):
//
//   2 0  0 0 0 9 0  0 0 7 5 0  8
//   └┬┘  └───┬───┘  └───┬───┘  └ dígito verificador
//  prefijo  código del   peso en gramos (o precio en $)
//           producto (PLU)
//
// El prefijo (20 a 29), la cantidad de dígitos del PLU (4, 5 o 6) y si la etiqueta
// trae peso o precio se configuran en Configuración → Balanza.

export const CONFIG_BALANZA_DEFECTO = { prefijos: '20,21,22,23,24,25,26,27,28,29', digitos_plu: 5, contenido: 'peso' }

export const leerConfigBalanza = (c = {}) => ({
  prefijos: c.balanza_prefijos ?? CONFIG_BALANZA_DEFECTO.prefijos,
  digitos_plu: Number(c.balanza_digitos_plu) || CONFIG_BALANZA_DEFECTO.digitos_plu,
  contenido: c.balanza_contenido === 'precio' ? 'precio' : 'peso',
})

// Dígito verificador EAN-13 (sobre los primeros 12 dígitos)
export const digitoEAN = (doce) => {
  let suma = 0
  for (let i = 0; i < 12; i++) suma += Number(doce[i]) * (i % 2 === 0 ? 1 : 3)
  return String((10 - (suma % 10)) % 10)
}

// ¿Es una etiqueta de balanza? Devuelve null si no lo es.
// Si lo es: { plu, valor, valido } (valido=false → dígito verificador malo, se leyó mal)
export function leerEtiqueta(codigo, cfg = CONFIG_BALANZA_DEFECTO) {
  const c = String(codigo || '').trim()
  if (!/^\d{13}$/.test(c)) return null
  const prefijos = String(cfg.prefijos || '').split(/[,\s]+/).filter(Boolean)
  if (!prefijos.some(p => c.startsWith(p))) return null
  const largoPrefijo = prefijos.find(p => c.startsWith(p)).length
  const n = Number(cfg.digitos_plu) || 5
  const plu = c.slice(largoPrefijo, largoPrefijo + n)
  const valor = Number(c.slice(largoPrefijo + n, 12))
  return { plu, valor, valido: digitoEAN(c) === c[12] }
}

// Busca el producto cuyo código coincide con el PLU (sin importar ceros a la izquierda: 00090 = 90 = 090)
export const buscarPorPLU = (productos, plu) => {
  const n = Number(plu)
  return productos.find(p => p.activo !== false && /^\d+$/.test(String(p.codigo || '')) && Number(p.codigo) === n)
}

/**
 * Cantidad a agregar al carro según la etiqueta y el tipo del producto:
 *   kilo  → kg        peso → gramos       unidad → unidades
 */
export function cantidadEtiqueta(producto, valor, cfg = CONFIG_BALANZA_DEFECTO) {
  const precio = Number(producto.precio) || 0
  if (cfg.contenido === 'precio') {
    // La etiqueta trae el precio total: se calcula cuánto peso corresponde
    if (!precio) return 0
    if (producto.tipo === 'kilo') return Math.round((valor / precio) * 1000) / 1000
    if (producto.tipo === 'peso') return Math.round((valor / precio) * 100)
    return Math.max(1, Math.round(valor / precio))
  }
  // La etiqueta trae el peso en gramos
  if (producto.tipo === 'kilo') return Math.round(valor) / 1000
  if (producto.tipo === 'peso') return Math.round(valor)
  return 1
}

// Arma un código de prueba (para el probador en Configuración)
export function codigoDePrueba(plu, valor, cfg = CONFIG_BALANZA_DEFECTO) {
  const prefijo = String(cfg.prefijos || '20').split(/[,\s]+/).filter(Boolean)[0] || '20'
  const n = Number(cfg.digitos_plu) || 5
  const largoValor = 12 - prefijo.length - n
  const doce = prefijo + String(plu).padStart(n, '0').slice(-n) + String(Math.round(valor)).padStart(largoValor, '0').slice(-largoValor)
  return doce + digitoEAN(doce)
}
