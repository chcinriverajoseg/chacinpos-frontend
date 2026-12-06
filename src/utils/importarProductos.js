// Leer productos desde un Excel (.xlsx) o CSV, y descargar la plantilla.
// La librería de Excel se carga solo cuando se usa.

const COLUMNAS = [
  { clave: 'nombre',    titulo: 'Nombre',       alias: ['nombre', 'producto', 'descripcion', 'articulo'] },
  { clave: 'codigo',    titulo: 'Código',       alias: ['codigo', 'cod', 'sku', 'codigo de barras', 'barcode'] },
  { clave: 'categoria', titulo: 'Categoría',    alias: ['categoria', 'familia', 'rubro'] },
  { clave: 'tipo',      titulo: 'Tipo',         alias: ['tipo', 'unidad de venta', 'se vende por'] },
  { clave: 'precio',    titulo: 'Precio',       alias: ['precio', 'precio venta', 'precio de venta', 'pvp'] },
  { clave: 'costo',     titulo: 'Costo',        alias: ['costo', 'precio costo', 'precio de costo', 'costo unitario'] },
  { clave: 'stock',     titulo: 'Stock',        alias: ['stock', 'cantidad', 'existencia', 'inventario'] },
  { clave: 'stock_min', titulo: 'Stock mínimo', alias: ['stock minimo', 'stock min', 'minimo', 'stock_min'] },
  { clave: 'emoji',     titulo: 'Emoji',        alias: ['emoji', 'icono'] },
]

const CATEGORIAS = ['Panaderia', 'Lacteos', 'Carniceria', 'Abarrotes', 'Bebidas', 'Verduras', 'Limpieza', 'Otro']

const normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[_\-.*]/g, ' ').replace(/\s+/g, ' ').trim()

// "Por kilo", "kg", "KILO" → kilo · "gramos", "gr", "peso" → peso · el resto → unidad
const leerTipo = (v) => {
  const t = normalizar(v)
  if (!t) return 'unidad'
  if (/^(kilo|kilos|kg|por kilo|x kilo|kgs)$/.test(t)) return 'kilo'
  if (/^(peso|gramo|gramos|gr|g|grs|por peso|por gramo|100g|100 g)/.test(t)) return 'peso'
  if (/^(unidad|unidades|un|und|u|uds|por unidad|c\/u)$/.test(t)) return 'unidad'
  return t   // queda inválido y se marca como error
}

// Si la categoría coincide con una conocida (sin importar tildes ni mayúsculas) se usa esa
const leerCategoria = (v) => {
  const t = String(v ?? '').trim()
  if (!t) return 'Otro'
  return CATEGORIAS.find(c => normalizar(c) === normalizar(t)) || t
}

const textoCelda = (v) => {
  if (v === null || v === undefined) return ''
  if (typeof v === 'object') {
    if ('result' in v) return textoCelda(v.result)          // fórmula
    if ('text' in v) return String(v.text)                    // hipervínculo
    if (Array.isArray(v.richText)) return v.richText.map(r => r.text).join('')
  }
  if (typeof v === 'number') return v      // los números de Excel se mantienen tal cual (0.125 kg)
  return String(v).trim()
}

// CSV simple: separador ; o , (Excel en Chile usa ;), con comillas
function leerCSV(texto) {
  const primera = texto.split(/\r?\n/)[0] || ''
  const sep = (primera.match(/;/g) || []).length >= (primera.match(/,/g) || []).length ? ';' : ','
  const filas = []
  let fila = [], campo = '', comillas = false
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++ }
      else if (c === '"') comillas = false
      else campo += c
    } else if (c === '"') comillas = true
    else if (c === sep) { fila.push(campo); campo = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++
      fila.push(campo); filas.push(fila); fila = []; campo = ''
    } else campo += c
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila) }
  return filas
}

async function leerFilas(archivo) {
  const nombre = archivo.name.toLowerCase()
  if (nombre.endsWith('.csv')) return leerCSV(await archivo.text())
  if (!nombre.endsWith('.xlsx')) throw new Error('El archivo debe ser .xlsx o .csv (si es .xls antiguo, guárdalo como .xlsx)')
  const { default: ExcelJS } = await import('exceljs')
  const libro = new ExcelJS.Workbook()
  await libro.xlsx.load(await archivo.arrayBuffer())
  // La hoja "Productos" si existe; si no, la primera
  const hoja = libro.getWorksheet('Productos') || libro.worksheets[0]
  if (!hoja) throw new Error('El archivo no tiene hojas')
  const filas = []
  hoja.eachRow({ includeEmpty: true }, (row) => {
    const valores = []
    for (let c = 1; c <= Math.max(row.cellCount, COLUMNAS.length); c++) valores.push(textoCelda(row.getCell(c).value))
    filas.push(valores)
  })
  return filas
}

/**
 * Lee el archivo y devuelve { productos, columnasEncontradas, faltantes }.
 * Cada producto trae "fila" (número de fila en el Excel) y "error" si algo está mal.
 */
export async function leerArchivoProductos(archivo) {
  const filas = await leerFilas(archivo)
  // Buscar la fila de encabezados entre las primeras 10
  let iEnc = -1, mapa = {}
  for (let i = 0; i < Math.min(filas.length, 10) && iEnc < 0; i++) {
    const m = {}
    filas[i].forEach((celda, c) => {
      const n = normalizar(celda)
      const col = COLUMNAS.find(col => col.alias.includes(n))
      if (col && m[col.clave] === undefined) m[col.clave] = c
    })
    if (m.nombre !== undefined && m.precio !== undefined) { iEnc = i; mapa = m }
  }
  if (iEnc < 0) throw new Error('No encontré las columnas "Nombre" y "Precio". Usa la plantilla.')

  const productos = []
  const vistos = new Set()
  for (let i = iEnc + 1; i < filas.length; i++) {
    const f = filas[i]
    const valor = (clave) => {
      if (mapa[clave] === undefined) return ''
      const v = f[mapa[clave]]
      return typeof v === 'number' ? v : String(v ?? '').trim()
    }
    if (COLUMNAS.every(c => valor(c.clave) === '')) continue   // fila vacía
    const p = {
      fila: i + 1,
      nombre: String(valor('nombre')),
      codigo: String(valor('codigo')),
      categoria: leerCategoria(valor('categoria')),
      tipo: leerTipo(valor('tipo')),
      precio: valor('precio'),
      costo: valor('costo'),
      stock: valor('stock'),
      stock_min: valor('stock_min'),
      emoji: String(valor('emoji')),
    }
    const num = (v) => {
      if (v === '' || v === null) return null
      if (typeof v === 'number') return v
      let t = String(v).replace(/\$/g, '').replace(/\s/g, '')
      // "1.290" o "12.990,5" (formato chileno con punto de miles) → quitar los puntos
      if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '')
      return Number(t.replace(',', '.'))
    }
    const precio = num(p.precio)
    const err = []
    if (!p.nombre) err.push('falta el nombre')
    if (!['unidad', 'kilo', 'peso'].includes(p.tipo)) err.push(`tipo "${p.tipo}" no válido (unidad, kilo o peso)`)
    if (precio === null || !Number.isFinite(precio) || precio <= 0) err.push('precio no válido')
    ;['costo', 'stock', 'stock_min'].forEach(k => {
      const n = num(p[k])
      if (n !== null && (!Number.isFinite(n) || n < 0)) err.push(`${k === 'stock_min' ? 'stock mínimo' : k} no válido`)
    })
    const clave = p.codigo ? `c:${p.codigo.toLowerCase()}` : `n:${p.nombre.toLowerCase()}`
    if (p.nombre && vistos.has(clave)) err.push('repetido en el archivo')
    vistos.add(clave)
    // Números ya limpios ("$1.290" → 1290, "0,5" → 0.5) para el servidor
    p.precio = precio; p.costo = num(p.costo); p.stock = num(p.stock); p.stock_min = num(p.stock_min)
    if (err.length) p.error = err.join(', ')
    productos.push(p)
  }
  const faltantes = COLUMNAS.filter(c => mapa[c.clave] === undefined).map(c => c.titulo)
  return { productos, faltantes }
}

export async function descargarPlantilla() {
  const { default: ExcelJS } = await import('exceljs')
  const libro = new ExcelJS.Workbook()
  const ws = libro.addWorksheet('Productos', { views: [{ state: 'frozen', ySplit: 1 }] })
  ws.columns = COLUMNAS.map(c => ({ header: c.titulo, key: c.clave, width: c.clave === 'nombre' ? 28 : 14 }))
  ;[
    { nombre: 'Lomo vetado', codigo: '101', categoria: 'Carniceria', tipo: 'kilo', precio: 12990, costo: 8900, stock: 25.5, stock_min: 5, emoji: '🥩' },
    { nombre: 'Coca-Cola 2L', codigo: '7801610001196', categoria: 'Bebidas', tipo: 'unidad', precio: 1990, costo: 1200, stock: 48, stock_min: 6, emoji: '🥤' },
    { nombre: 'Jamón pierna', codigo: '', categoria: 'Fiambreria', tipo: 'peso', precio: 1490, costo: 900, stock: 4, stock_min: 1, emoji: '🍖' },
  ].forEach(r => ws.addRow(r))
  const enc = ws.getRow(1)
  enc.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  enc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16A34A' } }
  ws.getColumn('precio').numFmt = '"$"#,##0'
  ws.getColumn('costo').numFmt = '"$"#,##0'
  ws.getColumn('codigo').numFmt = '@'

  const ayuda = libro.addWorksheet('Instrucciones')
  ayuda.columns = [{ width: 18 }, { width: 80 }]
  ;[
    ['Columna', 'Qué escribir'],
    ['Nombre *', 'Obligatorio. Nombre del producto como aparecerá en la caja.'],
    ['Código', 'Opcional. Código interno o de barras. Si el código ya existe, ese producto se ACTUALIZA. Si lo dejas vacío, se busca por nombre y si no existe se crea con un código automático.'],
    ['Categoría', 'Panaderia, Lacteos, Carniceria, Abarrotes, Bebidas, Verduras, Limpieza u Otro (puedes escribir otra).'],
    ['Tipo', 'unidad (se vende por unidad), kilo (precio por kg, stock en kg) o peso (precio por 100 g, stock en kg).'],
    ['Precio *', 'Obligatorio. Precio de venta con IVA. Para "kilo" es por kg; para "peso" es por 100 g.'],
    ['Costo', 'Opcional. Costo de compra (para calcular la utilidad).'],
    ['Stock', 'Opcional. Unidades o kilos disponibles. Al actualizar un producto, si lo dejas vacío no se cambia.'],
    ['Stock mínimo', 'Opcional. Bajo esta cantidad aparece la alerta de stock bajo.'],
    ['Emoji', 'Opcional. Ícono que se ve en la caja (ej: 🥩 🥤 🍞).'],
    [],
    ['Importante', 'No cambies los nombres de las columnas. Borra las filas de ejemplo antes de importar.'],
  ].forEach((r, i) => { const row = ayuda.addRow(r); if (i === 0) row.font = { bold: true } })
  ayuda.getColumn(2).alignment = { wrapText: true, vertical: 'top' }

  const buffer = await libro.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'plantilla-productos-chacinpos.xlsx'
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
