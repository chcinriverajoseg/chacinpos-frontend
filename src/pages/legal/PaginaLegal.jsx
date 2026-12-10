import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingCart } from 'lucide-react'

// Marco común de las páginas legales (términos y privacidad)
export const ACTUALIZADO = '10 de diciembre de 2026'
export const CORREO = 'josegregoriochacin@gmail.com'
export const WHATSAPP_TEXTO = '+56 9 4401 9952'

export function Seccion({ titulo, children }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-gray-900 pt-4">{titulo}</h2>
      <div className="space-y-2 text-gray-700 leading-relaxed">{children}</div>
    </section>
  )
}

export default function PaginaLegal({ titulo, children }) {
  useEffect(() => { document.title = `${titulo} · ChacinPOS`; window.scrollTo(0, 0) }, [titulo])
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-semibold text-gray-900">
            <span className="w-8 h-8 rounded-lg bg-green-600 text-white flex items-center justify-center"><ShoppingCart size={16}/></span>
            ChacinPOS
          </Link>
          <Link to="/login" className="text-sm text-green-700 hover:underline">Ingresar</Link>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-10 text-[15px]">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{titulo}</h1>
        <p className="text-sm text-gray-500 mt-1">Última actualización: {ACTUALIZADO}</p>
        <div className="mt-6 space-y-2">{children}</div>
        <div className="mt-12 pt-6 border-t border-gray-100 flex flex-wrap gap-5 text-sm text-gray-500">
          <Link to="/terminos" className="hover:text-gray-800">Términos de servicio</Link>
          <Link to="/privacidad" className="hover:text-gray-800">Política de privacidad</Link>
          <Link to="/" className="hover:text-gray-800">Volver al inicio</Link>
        </div>
      </main>
    </div>
  )
}
