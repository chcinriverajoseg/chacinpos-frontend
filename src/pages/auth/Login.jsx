import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ShoppingCart, Eye, EyeOff, Lock, User } from 'lucide-react'
import { useStore } from '../../store/useStore'
import api from '../../api/axios'
import BotonDemo from '../../components/BotonDemo'
import { rutaInicio } from '../../utils/permisos'

export default function Login() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  // Si la sesión se cerró por un motivo (plan vencido, negocio suspendido...), se muestra aquí
  const [error, setError]       = useState(() => {
    try {
      const aviso = sessionStorage.getItem('chacinpos-aviso') || ''
      sessionStorage.removeItem('chacinpos-aviso')
      return aviso
    } catch { return '' }
  })
  const [loading, setLoading]   = useState(false)
  const [olvido, setOlvido]     = useState(false)
  const { setUser } = useStore()
  const navigate    = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await api.post('/auth/login', { email, password })
      setUser(res.data.usuario, res.data.token)
      navigate(rutaInicio(res.data.usuario?.rol))
    } catch (err) {
      setError(err.response?.data?.error || 'Error al conectar con el servidor')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-green-600 shadow-lg mb-4">
            <ShoppingCart size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">ChacinPOS</h1>
          <p className="text-gray-500 text-sm mt-1">Sistema de punto de venta — Chile</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Correo electrónico</label>
              <div className="relative">
                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  className="w-full px-3 py-2 pl-9 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"
                  placeholder="usuario@correo.cl" required />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Contraseña</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                  className="w-full px-3 py-2 pl-9 pr-9 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"
                  placeholder="••••••••" required />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>

            <div className="text-right -mt-1">
              <button type="button" onClick={() => setOlvido(o => !o)} className="text-xs text-green-700 hover:underline">
                ¿Olvidaste tu contraseña?
              </button>
            </div>
            {olvido && (
              <div className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-1">
                <p><span className="font-medium">Cajeros y bodega:</span> pide al administrador que te dé una contraseña temporal
                  (Configuración → Usuarios → ícono de llave). Al entrar te pedirá crear una nueva.</p>
                <p><span className="font-medium">Administrador:</span> contacta al soporte de ChacinPOS.</p>
              </div>
            )}

            {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

            <button type="submit" disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-40 flex items-center justify-center gap-2">
              {loading
                ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : 'Ingresar'}
            </button>
          </form>
        </div>
        <div className="text-center mt-4">
          <BotonDemo texto="¿Solo quieres mirar? Probar la demo" className="!px-3 !py-1.5 text-sm text-green-700 hover:bg-green-50" />
        </div>
        <p className="text-center text-xs text-gray-400 mt-6">
          ChacinPOS v1.0 · Hecho en Chile 🇨🇱 ·{' '}
          <Link to="/terminos" className="hover:text-gray-600 underline">Términos</Link> ·{' '}
          <Link to="/privacidad" className="hover:text-gray-600 underline">Privacidad</Link>
        </p>
      </div>
    </div>
  )
}