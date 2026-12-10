import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlayCircle } from 'lucide-react'
import api from '../api/axios'
import { useStore } from '../store/useStore'

// "Probar demo": entra a una carnicería de ejemplo, sin crear cuenta.
// El servidor la deja como nueva cada pocas horas.
export default function BotonDemo({ className = '', texto = 'Probar demo gratis' }) {
  const { setUser } = useStore()
  const navigate = useNavigate()
  const [cargando, setCargando] = useState(false)

  const entrar = async () => {
    setCargando(true)
    try {
      const res = await api.post('/auth/demo')
      setUser(res.data.usuario, res.data.token)
      navigate('/pos')
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo abrir la demo. Intenta de nuevo en un momento.')
      setCargando(false)
    }
  }

  return (
    <button type="button" onClick={entrar} disabled={cargando}
      className={`inline-flex items-center justify-center gap-2 font-semibold px-5 py-3 rounded-xl transition-colors disabled:opacity-60 ${className}`}>
      <PlayCircle size={18} /> {cargando ? 'Preparando la demo…' : texto}
    </button>
  )
}
