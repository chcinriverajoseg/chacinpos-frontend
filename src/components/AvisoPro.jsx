import { Sparkles } from 'lucide-react'
import { linkWhatsApp } from '../utils/plan'

// Pantalla de una función del plan Pro cuando el negocio tiene el Básico
export default function AvisoPro({ titulo, texto }) {
  return (
    <div className="p-6 max-w-xl mx-auto">
      <div className="bg-white border border-gray-100 rounded-2xl p-6 text-center">
        <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center mx-auto mb-3">
          <Sparkles className="text-green-600"/>
        </div>
        <h1 className="text-lg font-semibold text-gray-900">{titulo}</h1>
        <p className="text-sm text-gray-500 mt-1.5">{texto}</p>
        <p className="text-sm text-gray-700 mt-4">Es parte del <strong>plan Pro</strong>.</p>
        <a href={linkWhatsApp('Hola, quiero cambiarme al plan Pro de ChacinPOS.')} target="_blank" rel="noopener noreferrer"
          className="inline-block mt-4 px-4 py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700">
          Quiero el plan Pro
        </a>
      </div>
    </div>
  )
}
