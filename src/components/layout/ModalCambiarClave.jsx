import { useState } from 'react'
import { X, Eye, EyeOff, KeyRound, CheckCircle } from 'lucide-react'
import api from '../../api/axios'

// Cambiar la propia contraseña. Si "obligatorio", no se puede cerrar
// (cuando el administrador entregó una clave temporal).
export default function ModalCambiarClave({ obligatorio = false, onClose, onCambiada }) {
  const [actual, setActual]   = useState('')
  const [nueva, setNueva]     = useState('')
  const [repetir, setRepetir] = useState('')
  const [ver, setVer]         = useState(false)
  const [error, setError]     = useState('')
  const [enviando, setEnviando] = useState(false)
  const [listo, setListo]     = useState(false)

  const guardar = async (e) => {
    e.preventDefault()
    if (nueva.length < 8) return setError('La nueva contraseña debe tener al menos 8 caracteres')
    if (nueva !== repetir) return setError('Las contraseñas nuevas no coinciden')
    if (nueva === actual) return setError('La nueva contraseña debe ser distinta a la actual')
    setEnviando(true); setError('')
    try {
      await api.post('/auth/cambiar-clave', { actual, nueva })
      setListo(true)
      onCambiada?.()
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo cambiar la contraseña')
    } finally {
      setEnviando(false)
    }
  }

  const campo = (label, valor, set, auto) => (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      <input type={ver ? 'text' : 'password'} value={valor} onChange={e => set(e.target.value)} autoComplete={auto}
        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"/>
    </div>
  )

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl p-6">
        {listo ? (
          <div className="text-center space-y-3 py-4">
            <CheckCircle size={44} className="mx-auto text-green-600"/>
            <p className="font-semibold text-gray-900">Contraseña actualizada</p>
            <p className="text-sm text-gray-500">La próxima vez entra con tu nueva contraseña.</p>
            <button onClick={onClose} className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium">Listo</button>
          </div>
        ) : (
          <form onSubmit={guardar} className="space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <KeyRound size={18} className="text-green-600"/>
                <h2 className="text-base font-semibold text-gray-900">Cambiar contraseña</h2>
              </div>
              {!obligatorio && (
                <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18}/></button>
              )}
            </div>
            {obligatorio && (
              <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                El administrador te dio una contraseña temporal. Crea una nueva para continuar.
              </p>
            )}
            {campo(obligatorio ? 'Contraseña temporal' : 'Contraseña actual', actual, setActual, 'current-password')}
            {campo('Nueva contraseña (mínimo 8 caracteres)', nueva, setNueva, 'new-password')}
            {campo('Repite la nueva contraseña', repetir, setRepetir, 'new-password')}
            <button type="button" onClick={() => setVer(v => !v)} className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
              {ver ? <EyeOff size={13}/> : <Eye size={13}/>} {ver ? 'Ocultar' : 'Mostrar'} contraseñas
            </button>
            {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
            <button type="submit" disabled={enviando || !actual || !nueva || !repetir}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2 rounded-lg text-sm disabled:opacity-40">
              {enviando ? 'Guardando…' : 'Cambiar contraseña'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
