import { useState, useRef } from 'react'
import { X, Upload, Download, FileSpreadsheet, CheckCircle, AlertTriangle } from 'lucide-react'
import api from '../../api/axios'
import { clp } from '../../utils/formato'
import { leerArchivoProductos, descargarPlantilla } from '../../utils/importarProductos'

const UNIDAD = { unidad: 'uds', kilo: 'kg', peso: 'kg' }
const PRECIO = { unidad: '', kilo: '/kg', peso: '/100g' }

// Importar productos desde Excel: plantilla → elegir archivo → revisar → importar
export default function ModalImportar({ productos: existentes, onClose, onImportado }) {
  const [archivo, setArchivo]         = useState(null)
  const [filas, setFilas]             = useState([])
  const [faltantes, setFaltantes]     = useState([])
  const [actualizar, setActualizar]   = useState(true)
  const [leyendo, setLeyendo]         = useState(false)
  const [importando, setImportando]   = useState(false)
  const [error, setError]             = useState('')
  const [resultado, setResultado]     = useState(null)
  const input = useRef(null)

  // ¿El producto ya existe? (mismo criterio que el servidor: código, o nombre si no trae código)
  const porCodigo = new Map(existentes.filter(p => p.codigo).map(p => [String(p.codigo).toLowerCase(), p]))
  const porNombre = new Map(existentes.map(p => [String(p.nombre).toLowerCase(), p]))
  const existente = (f) => f.codigo ? porCodigo.get(f.codigo.toLowerCase()) : porNombre.get(f.nombre.toLowerCase())

  const conError   = filas.filter(f => f.error)
  const validas    = filas.filter(f => !f.error)
  const nuevos     = validas.filter(f => !existente(f))
  const existentesEnArchivo = validas.filter(f => existente(f))

  const elegir = async (e) => {
    const a = e.target.files?.[0]
    e.target.value = ''
    if (!a) return
    setArchivo(a); setError(''); setResultado(null); setLeyendo(true)
    try {
      const { productos, faltantes } = await leerArchivoProductos(a)
      if (productos.length === 0) throw new Error('El archivo no tiene productos')
      if (productos.length > 2000) throw new Error('Máximo 2.000 productos por archivo')
      setFilas(productos); setFaltantes(faltantes)
    } catch (err) {
      setFilas([]); setError(err.message || 'No se pudo leer el archivo')
    } finally {
      setLeyendo(false)
    }
  }

  const importar = async () => {
    setImportando(true); setError('')
    try {
      const { data } = await api.post('/productos/importar', {
        productos: validas,
        actualizar_existentes: actualizar,
      })
      setResultado(data)
      onImportado()
    } catch (err) {
      const d = err.response?.data
      setError(d?.error || 'No se pudo importar')
      if (Array.isArray(d?.errores)) {
        const porFila = new Map(d.errores.map(x => [x.fila, x.error]))
        setFilas(fs => fs.map(f => porFila.has(f.fila) ? { ...f, error: porFila.get(f.fila) } : f))
      }
    } finally {
      setImportando(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 pt-5 pb-4 border-b border-gray-100 flex justify-between items-start">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Importar productos desde Excel</h2>
            <p className="text-xs text-gray-500">Carga o actualiza muchos productos de una vez</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X size={18}/></button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {resultado ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle size={48} className="mx-auto text-green-600"/>
              <p className="text-lg font-semibold text-gray-900">Importación lista</p>
              <p className="text-sm text-gray-600">
                {resultado.creados} producto{resultado.creados === 1 ? '' : 's'} nuevo{resultado.creados === 1 ? '' : 's'}
                {' · '}{resultado.actualizados} actualizado{resultado.actualizados === 1 ? '' : 's'}
                {resultado.omitidos ? ` · ${resultado.omitidos} sin cambios (ya existían)` : ''}
              </p>
              <button onClick={onClose} className="mt-2 px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium">Listo</button>
            </div>
          ) : <>
            <div className="grid sm:grid-cols-2 gap-3">
              <button onClick={() => descargarPlantilla().catch(() => setError('No se pudo descargar la plantilla'))}
                className="flex items-center gap-3 p-4 border border-gray-200 rounded-xl hover:bg-gray-50 text-left">
                <Download size={20} className="text-green-600 shrink-0"/>
                <div>
                  <p className="text-sm font-medium text-gray-900">1. Descargar plantilla</p>
                  <p className="text-xs text-gray-500">Excel con las columnas y ejemplos</p>
                </div>
              </button>
              <button onClick={() => input.current?.click()} disabled={leyendo}
                className="flex items-center gap-3 p-4 border-2 border-dashed border-green-300 bg-green-50/50 rounded-xl hover:bg-green-50 text-left disabled:opacity-60">
                <Upload size={20} className="text-green-600 shrink-0"/>
                <div>
                  <p className="text-sm font-medium text-gray-900">2. Elegir archivo</p>
                  <p className="text-xs text-gray-500">{leyendo ? 'Leyendo…' : archivo ? archivo.name : '.xlsx o .csv'}</p>
                </div>
              </button>
              <input ref={input} type="file" accept=".xlsx,.csv" onChange={elegir} className="hidden"/>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                <AlertTriangle size={16} className="mt-0.5 shrink-0"/>{error}
              </div>
            )}

            {filas.length > 0 && <>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-700">{filas.length} filas</span>
                <span className="px-2.5 py-1 rounded-full bg-green-50 text-green-700">{nuevos.length} nuevos</span>
                <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">{existentesEnArchivo.length} ya existen</span>
                {conError.length > 0 && <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-700">{conError.length} con errores (no se importan)</span>}
              </div>
              {faltantes.length > 0 && (
                <p className="text-xs text-gray-500">Columnas no encontradas (se usan valores por defecto): {faltantes.join(', ')}</p>
              )}

              <div className="border border-gray-100 rounded-xl overflow-hidden">
                <div className="max-h-80 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr className="text-gray-500">
                        <th className="text-left px-3 py-2 font-medium">Fila</th>
                        <th className="text-left px-3 py-2 font-medium">Producto</th>
                        <th className="text-left px-3 py-2 font-medium">Código</th>
                        <th className="text-left px-3 py-2 font-medium">Categoría</th>
                        <th className="text-right px-3 py-2 font-medium">Precio</th>
                        <th className="text-right px-3 py-2 font-medium">Stock</th>
                        <th className="text-left px-3 py-2 font-medium">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {filas.map(f => {
                        const ex = !f.error && existente(f)
                        return (
                          <tr key={f.fila} className={f.error ? 'bg-red-50/60' : ''}>
                            <td className="px-3 py-1.5 text-gray-400">{f.fila}</td>
                            <td className="px-3 py-1.5 text-gray-900">{f.emoji} {f.nombre || '—'}</td>
                            <td className="px-3 py-1.5 text-gray-500">{f.codigo || <span className="text-gray-300">auto</span>}</td>
                            <td className="px-3 py-1.5 text-gray-500">{f.categoria}</td>
                            <td className="px-3 py-1.5 text-right">{Number.isFinite(f.precio) ? `${clp(f.precio)}${PRECIO[f.tipo] || ''}` : '—'}</td>
                            <td className="px-3 py-1.5 text-right text-gray-600">
                              {f.stock === null ? <span className="text-gray-300">{ex ? 'sin cambio' : '0'}</span>
                                : `${Number(f.stock).toLocaleString('es-CL', { maximumFractionDigits: 3 })} ${UNIDAD[f.tipo] || ''}`}
                            </td>
                            <td className="px-3 py-1.5">
                              {f.error
                                ? <span className="text-red-600">{f.error}</span>
                                : ex
                                  ? <span className="text-blue-700">{actualizar ? 'Se actualiza' : 'Se omite'}</span>
                                  : <span className="text-green-700">Nuevo</span>}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {existentesEnArchivo.length > 0 && (
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={actualizar} onChange={e => setActualizar(e.target.checked)} className="accent-green-600"/>
                  Actualizar los {existentesEnArchivo.length} productos que ya existen (precio, categoría, costo, stock)
                </label>
              )}
            </>}

            {filas.length === 0 && !error && (
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl text-sm text-gray-600">
                <FileSpreadsheet size={20} className="text-gray-400 shrink-0"/>
                Llena la plantilla en Excel o Google Sheets (una fila por producto), guárdala y elígela aquí.
                Antes de guardar verás una vista previa.
              </div>
            )}
          </>}
        </div>

        {!resultado && (
          <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-2">
            <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancelar</button>
            <button onClick={importar} disabled={importando || validas.length === 0 || (nuevos.length === 0 && !actualizar)}
              className="px-4 py-2 text-sm text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-40">
              {importando ? 'Importando…' : `Importar ${actualizar ? validas.length : nuevos.length} producto${(actualizar ? validas.length : nuevos.length) === 1 ? '' : 's'}`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
