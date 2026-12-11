import { useEffect, useState } from 'react'
import { pendientesDe, alCambiarCola } from './offline'

// true mientras el equipo tiene internet (según el navegador)
export function useEnLinea() {
  const [enLinea, setEnLinea] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setEnLinea(true)
    const off = () => setEnLinea(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  return enLinea
}

// Ventas guardadas en este equipo que aún no llegan al servidor (de este usuario)
export function usePendientes(usuarioId) {
  const [lista, setLista] = useState(() => pendientesDe(usuarioId))
  useEffect(() => {
    setLista(pendientesDe(usuarioId))
    return alCambiarCola(() => setLista(pendientesDe(usuarioId)))
  }, [usuarioId])
  return lista
}
