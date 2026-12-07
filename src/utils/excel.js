// Exporta el reporte a un archivo Excel (.xlsx) con varias hojas.
// La librería se carga solo al exportar, así no hace más lenta la app.

const NOMBRE_MEDIO = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia', mixto: 'Mixto', fiado: 'Fiado' }
const FORMATO_PESOS = '"$"#,##0'
const VERDE = 'FF16A34A'

// Excel guarda las fechas sin zona horaria: se escribe la hora de Chile tal cual
const PARTES = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
})
const fechaLocal = (iso) => {
  const p = Object.fromEntries(PARTES.formatToParts(new Date(iso)).map(x => [x.type, x.value]))
  return new Date(Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second))
}
const diaExcel = (ymd) => { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)) }
const unidad = (tipo) => tipo === 'kilo' ? 'kg' : tipo === 'peso' ? 'g' : 'uds'

// Encabezado verde, columnas con ancho y filtro
function hoja(libro, nombre, columnas, filas) {
  const ws = libro.addWorksheet(nombre, { views: [{ state: 'frozen', ySplit: 1 }] })
  ws.columns = columnas.map(c => ({ header: c.titulo, key: c.clave, width: c.ancho || 14 }))
  filas.forEach(f => ws.addRow(f))
  const enc = ws.getRow(1)
  enc.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  enc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VERDE } }
  columnas.forEach((c, i) => {
    if (c.pesos) ws.getColumn(i + 1).numFmt = FORMATO_PESOS
    if (c.fecha) ws.getColumn(i + 1).numFmt = 'dd-mm-yyyy hh:mm'
    if (c.dia)   ws.getColumn(i + 1).numFmt = 'dd-mm-yyyy'
  })
  if (filas.length > 0) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columnas.length } }
  return ws
}

export async function exportarReporteExcel({ negocio, reporte, ventas }) {
  const { default: ExcelJS } = await import('exceljs')
  const libro = new ExcelJS.Workbook()
  libro.creator = 'ChacinPOS'
  libro.created = new Date()

  const { desde, hasta, resumen = {}, por_medio = {}, anuladas = {}, top_productos = [], por_dia = [], por_cajero = [], mermas = [] } = reporte

  // ── Resumen ──
  const ws = libro.addWorksheet('Resumen')
  ws.columns = [{ width: 32 }, { width: 18 }]
  ws.addRow([negocio]).font = { bold: true, size: 14 }
  ws.addRow([desde === hasta ? `Reporte del ${desde.split('-').reverse().join('-')}`
    : `Reporte del ${desde.split('-').reverse().join('-')} al ${hasta.split('-').reverse().join('-')}`])
  ws.addRow([`Generado el ${new Date().toLocaleString('es-CL')}`]).font = { color: { argb: 'FF888888' }, size: 9 }
  ws.addRow([])
  const transacciones = Number(resumen.transacciones) || 0
  const total = Number(resumen.total) || 0
  const filas = [
    ['Total ventas', total, true],
    ['Neto (sin IVA)', Number(resumen.neto) || 0, true],
    ['IVA 19%', Number(resumen.iva) || 0, true],
    ['Transacciones', transacciones, false],
    ['Venta promedio', transacciones ? Math.round(total / transacciones) : 0, true],
    ['Descuentos dados', Number(resumen.descuentos) || 0, true],
    [],
    ['Efectivo', Number(por_medio.efectivo) || 0, true],
    ['Tarjeta', Number(por_medio.tarjeta) || 0, true],
    ['Transferencia', Number(por_medio.transferencia) || 0, true],
    ['Fiado (a cuenta)', Number(por_medio.fiado) || 0, true],
    ['Abonos de fiado recibidos', Number(reporte.abonos?.total) || 0, true],
    [],
    ['Ventas anuladas (cantidad)', Number(anuladas.cantidad) || 0, false],
    ['Ventas anuladas (monto)', Number(anuladas.total) || 0, true],
    [],
    ['Mermas (a costo)', mermas.reduce((s, m) => s + Number(m.costo || 0), 0), true],
  ]
  filas.forEach(([etq, val, pesos]) => {
    const r = ws.addRow(etq ? [etq, val] : [])
    if (pesos) r.getCell(2).numFmt = FORMATO_PESOS
  })
  ws.getRow(5).font = { bold: true }

  // ── Ventas (una fila por venta) ──
  hoja(libro, 'Ventas', [
    { titulo: 'Fecha', clave: 'fecha', ancho: 18, fecha: true },
    { titulo: 'Folio', clave: 'folio', ancho: 9 },
    { titulo: 'Tipo', clave: 'tipo', ancho: 9 },
    { titulo: 'Estado', clave: 'estado', ancho: 10 },
    { titulo: 'Cliente', clave: 'cliente', ancho: 22 },
    { titulo: 'RUT cliente', clave: 'rut', ancho: 13 },
    { titulo: 'Cajero', clave: 'cajero', ancho: 16 },
    { titulo: 'Sucursal', clave: 'sucursal', ancho: 16 },
    { titulo: 'Subtotal', clave: 'subtotal', pesos: true },
    { titulo: 'Descuento', clave: 'descuento', pesos: true },
    { titulo: 'Total', clave: 'total', pesos: true },
    { titulo: 'Neto', clave: 'neto', pesos: true },
    { titulo: 'IVA', clave: 'iva', pesos: true },
    { titulo: 'Medio de pago', clave: 'medio', ancho: 14 },
    { titulo: 'Efectivo', clave: 'efectivo', pesos: true },
    { titulo: 'Tarjeta', clave: 'tarjeta', pesos: true },
    { titulo: 'Transferencia', clave: 'transferencia', pesos: true },
    { titulo: 'Fiado', clave: 'fiado', pesos: true },
    { titulo: 'Motivo anulación', clave: 'motivo', ancho: 26 },
  ], ventas.slice().reverse().map(v => {
    const pagos = Array.isArray(v.pagos) ? v.pagos : []
    const porMedio = { efectivo: 0, tarjeta: 0, transferencia: 0, fiado: 0 }
    if (pagos.length) pagos.forEach(p => { porMedio[p.medio] = (porMedio[p.medio] || 0) + Number(p.monto) })
    else porMedio.efectivo = Number(v.total)
    return {
      fecha: fechaLocal(v.created_at),
      folio: v.folio,
      tipo: v.tipo,
      estado: v.anulada ? 'Anulada' : 'Válida',
      cliente: v.cliente_nombre || 'Consumidor final',
      rut: v.cliente_rut || '',
      cajero: v.cajero || '',
      sucursal: v.sucursal || '',
      subtotal: Number(v.subtotal ?? (Number(v.total) + Number(v.descuento || 0))),
      descuento: Number(v.descuento) || 0,
      total: Number(v.total),
      neto: Number(v.neto),
      iva: Number(v.iva),
      medio: NOMBRE_MEDIO[v.medio_pago] || v.medio_pago || 'Efectivo',
      ...porMedio,
      motivo: v.motivo_anulacion || '',
    }
  }))

  // ── Por día ──
  hoja(libro, 'Por día', [
    { titulo: 'Día', clave: 'fecha', ancho: 14, dia: true },
    { titulo: 'Ventas', clave: 'transacciones', ancho: 10 },
    { titulo: 'Total', clave: 'total', ancho: 16, pesos: true },
  ], por_dia.map(d => ({ fecha: diaExcel(d.fecha), transacciones: d.transacciones, total: Number(d.total) })))

  // ── Productos ──
  hoja(libro, 'Productos', [
    { titulo: 'Producto', clave: 'nombre', ancho: 28 },
    { titulo: 'Cantidad', clave: 'cantidad', ancho: 12 },
    { titulo: 'Unidad', clave: 'unidad', ancho: 8 },
    { titulo: 'Descuentos', clave: 'descuento', pesos: true },
    { titulo: 'Total vendido', clave: 'total', ancho: 16, pesos: true },
  ], top_productos.map(p => ({
    nombre: p.nombre, cantidad: Number(p.vendido), unidad: unidad(p.tipo),
    descuento: Number(p.descuento) || 0, total: Number(p.total),
  })))

  // ── Por cajero ──
  hoja(libro, 'Por cajero', [
    { titulo: 'Cajero', clave: 'cajero', ancho: 22 },
    { titulo: 'Ventas', clave: 'transacciones', ancho: 10 },
    { titulo: 'Total', clave: 'total', ancho: 16, pesos: true },
  ], por_cajero.map(c => ({ cajero: c.cajero, transacciones: c.transacciones, total: Number(c.total) })))

  // ── Mermas ──
  hoja(libro, 'Mermas', [
    { titulo: 'Producto', clave: 'nombre', ancho: 28 },
    { titulo: 'Cantidad', clave: 'cantidad', ancho: 12 },
    { titulo: 'Unidad', clave: 'unidad', ancho: 8 },
    { titulo: 'Registros', clave: 'registros', ancho: 10 },
    { titulo: 'Costo perdido', clave: 'costo', ancho: 16, pesos: true },
  ], mermas.map(m => ({
    nombre: m.nombre, cantidad: Number(m.cantidad), unidad: m.tipo === 'unidad' ? 'uds' : 'kg',
    registros: m.registros, costo: Number(m.costo),
  })))

  // Descargar
  const buffer = await libro.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = desde === hasta ? `ventas-${desde}.xlsx` : `ventas-${desde}-al-${hasta}.xlsx`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
