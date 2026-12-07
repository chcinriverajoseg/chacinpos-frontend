import { useState, useEffect } from 'react'
import { Search, UserPlus } from 'lucide-react'
import api from '../../api/axios'
import { clp } from '../../utils/formato'

// Elegir el cliente al que se le fía (muestra cuánto debe y su límite)
export default function SelectorCliente({ seleccionado, onSeleccionar, montoFiado }) {
  const [clientes, setClientes] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [nuevo, setNuevo]       = useState(false)
  const [nombre, setNombre]     = useState('')
  const [telefono, setTelefono] = useState('')
  const [error, setError]       = useState('')

  useEffect(() => {
    api.get('/clientes').then(r => setClientes(r.data.clientes || [])).catch(() => setClientes([]))
  }, [])

  const filtrados = clientes.filter(c => !busqueda ||
    c.nombre.toLowerCase().includes(busqueda.toLowerCase()) || (c.rut || '').includes(busqueda) || (c.telefono || '').includes(busqueda)
  ).slice(0, 6)

  const crear = async () => {
    if (nombre.trim().length < 2) return setError('Escribe el nombre')
    try {
      const { data } = await api.post('/clientes', { nombre: nombre.trim(), telefono })
      setClientes(cs => [...cs, data.cliente])
      onSeleccionar(data.cliente)
      setNuevo(false); setNombre(''); setTelefono(''); setError('')
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo crear el cliente')
    }
  }

  if (seleccionado) {
    const saldo = Number(seleccionado.saldo) || 0
    const limite = Number(seleccionado.limite_credito) || 0
    const quedara = saldo + (montoFiado || 0)
    const excede = limite > 0 && quedara > limite
    return (
      <div className={`rounded-xl p-3 border text-sm ${excede ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
        <div className="flex justify-between items-start">
          <div>
            <p className="font-semibold text-gray-900">{seleccionado.nombre}</p>
            <p className="text-xs text-gray-600">
              Debe {clp(saldo)} → quedará en <span className="font-semibold">{clp(quedara)}</span>
              {limite > 0 && ` · límite ${clp(limite)}`}
            </p>
            {excede && <p className="text-xs text-red-700 font-medium mt-1">Pasa su límite de crédito: no se puede fiar este monto.</p>}
          </div>
          <button onClick={() => onSeleccionar(null)} className="text-xs text-gray-500 hover:underline">Cambiar</button>
        </div>
      </div>
    )
  }

  return (
    <div className="border border-gray-200 rounded-xl p-3 space-y-2">
      <p className="text-xs font-medium text-gray-500">¿A quién se le fía?</p>
      {!nuevo ? <>
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input autoFocus value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar cliente por nombre, RUT o teléfono"
            className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"/>
        </div>
        <div className="max-h-40 overflow-y-auto divide-y divide-gray-50">
          {filtrados.map(c => (
            <button key={c.id} onClick={() => onSeleccionar(c)} className="w-full flex justify-between items-center px-2 py-1.5 text-sm hover:bg-gray-50 rounded">
              <span className="text-gray-800">{c.nombre}</span>
              <span className={`text-xs ${Number(c.saldo) > 0 ? 'text-red-600' : 'text-gray-400'}`}>debe {clp(Number(c.saldo) || 0)}</span>
            </button>
          ))}
          {filtrados.length === 0 && <p className="text-xs text-gray-400 px-2 py-1">No hay clientes con ese nombre</p>}
        </div>
        <button onClick={() => { setNuevo(true); setNombre(busqueda) }} className="flex items-center gap-1 text-xs text-green-700 hover:underline">
          <UserPlus size={13}/> Cliente nuevo
        </button>
      </> : <>
        <div className="grid grid-cols-2 gap-2">
          <input autoFocus value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Nombre *"
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"/>
          <input value={telefono} onChange={e => setTelefono(e.target.value)} placeholder="Teléfono"
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"/>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button onClick={() => setNuevo(false)} className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-600">Volver</button>
          <button onClick={crear} className="flex-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium">Crear y elegir</button>
        </div>
      </>}
    </div>
  )
}
