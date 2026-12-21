import { Link } from 'react-router-dom'
import BotonDemo from '../../components/BotonDemo'
import { alTocarWhatsApp } from '../../utils/embudo'
import {
  ShoppingCart, Scale, BookUser, Trash2, Wallet, BarChart3, FileSpreadsheet,
  Users, ShieldCheck, Smartphone, Check, MessageCircle, ChevronDown, ScanLine,
} from 'lucide-react'

const WHATSAPP = '56944019952'
const linkWhatsApp = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`
const MSG_INFO = 'Hola, quiero saber más de ChacinPOS para mi negocio.'
const MSG_DEMO = 'Hola, quiero ver una demostración de ChacinPOS.'

const FUNCIONES = [
  { icon: Scale, titulo: 'Lee las etiquetas de tu balanza',
    texto: 'Escaneas la etiqueta del kilo de carne y el producto entra al carro con su peso y precio. Sin digitar nada.' },
  { icon: BookUser, titulo: 'Fiado con límite de crédito',
    texto: 'Anota lo que te deben, fija un tope por cliente y registra los abonos. Sabes en todo momento cuánto te deben.' },
  { icon: Trash2, titulo: 'Mermas y control de stock',
    texto: 'Registra la merma del día y cada movimiento queda en un historial: ventas, compras, ajustes y anulaciones.' },
  { icon: Wallet, titulo: 'Caja clara al cierre',
    texto: 'Apertura con fondo, retiros e ingresos de efectivo y cierre con el detalle por medio de pago y por cajero.' },
  { icon: BarChart3, titulo: 'Reportes del período que quieras',
    texto: 'Ventas por día, productos más vendidos, ventas por cajero y mermas. Todo exportable a Excel.' },
  { icon: FileSpreadsheet, titulo: 'Carga tus productos desde Excel',
    texto: 'Sube tu lista de productos y precios de una vez. También sirve para actualizar precios masivamente.' },
  { icon: Users, titulo: 'Usuarios con permisos',
    texto: 'Administrador, cajero y bodega. Cada uno ve solo lo que le corresponde y todo queda registrado.' },
  { icon: Smartphone, titulo: 'En PC, notebook o tablet',
    texto: 'Funciona en el navegador y se instala como app. Compatible con lector de código de barras e impresora térmica.' },
]

const PLANES = [
  {
    nombre: 'Básico', precio: '19.990', destacado: false,
    para: 'Para almacenes, carnicerías y negocios con un local.',
    incluye: [
      'Venta rápida con código de barras',
      'Venta por kilo y etiquetas de balanza',
      'Fiado con límite de crédito',
      'Inventario y alertas de stock bajo',
      'Caja con arqueo, devoluciones y anulaciones',
      'Boleta y reportes por fecha',
      'Hasta 2 usuarios',
    ],
  },
  {
    nombre: 'Pro', precio: '29.990', destacado: true,
    para: 'Para negocios que facturan o tienen más de un local.',
    incluye: [
      'Todo lo del plan Básico',
      'Factura y notas de crédito',
      'Varias sucursales y usuarios ilimitados',
      'Listas de precios y promociones',
      'Cotizaciones y despachos',
      'Mermas e historial de stock',
      'Reportes avanzados y exportar a Excel',
    ],
  },
]

const PREGUNTAS = [
  { p: '¿Emite boleta electrónica?',
    r: 'Estamos terminando la conexión con el SII. Mientras tanto puedes seguir usando tu boleta actual (la de tu máquina de pago o la e-Boleta del SII) y ChacinPOS lleva todo el resto: ventas, caja, stock y fiado.' },
  { p: '¿Necesito comprar equipos?',
    r: 'No. Basta un computador, notebook o tablet con internet. Si quieres más rapidez, puedes sumar un lector de código de barras USB y una impresora térmica de 58 u 80 mm.' },
  { p: '¿Funciona con mi balanza?',
    r: 'Sí, si tu balanza imprime etiquetas con código de barras (las que empiezan con 20 a 29). Se configura en minutos: tú eliges si la etiqueta trae el peso o el precio.' },
  { p: '¿Mis datos están seguros?',
    r: 'Cada negocio tiene sus datos separados, las contraseñas van cifradas y se hace un respaldo automático cifrado todos los días.' },
  { p: '¿Necesita internet?',
    r: 'Sí, ChacinPOS funciona en línea. Así puedes revisar tus ventas desde cualquier lugar, incluso desde el celular.' },
  { p: '¿Cómo empiezo?',
    r: 'Escríbenos por WhatsApp. Creamos tu negocio el mismo día, te ayudamos a cargar tus productos y te enseñamos a usarlo.' },
]

function MockPOS() {
  const items = [
    { n: 'Lomo vetado', d: '1,250 kg × $13.990', t: '17.488', balanza: true },
    { n: 'Posta negra', d: '0,860 kg × $10.490', t: '9.021', balanza: true },
    { n: 'Coca-Cola 1,5 L', d: '2 × $1.990', t: '3.980' },
    { n: 'Pan amasado', d: '1 × $2.200', t: '2.200' },
  ]
  return (
    <div className="relative">
      <div className="absolute -inset-4 bg-green-200/40 blur-2xl rounded-3xl" aria-hidden="true" />
      <div className="relative bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
            <span className="w-6 h-6 rounded-md bg-green-600 flex items-center justify-center">
              <ShoppingCart size={13} className="text-white" />
            </span>
            Punto de venta
          </div>
          <span className="text-[11px] text-gray-500">Caja 1 · Turno abierto</span>
        </div>
        <div className="px-4 pt-3">
          <div className="flex items-center gap-2 text-xs text-green-800 bg-green-50 border border-green-100 rounded-lg px-3 py-2">
            <ScanLine size={14} /> Etiqueta de balanza leída: Posta negra 0,860 kg
          </div>
        </div>
        <ul className="px-4 py-2 divide-y divide-gray-100">
          {items.map(i => (
            <li key={i.n} className="flex items-center justify-between py-2.5">
              <div>
                <p className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
                  {i.n}
                  {i.balanza && <Scale size={12} className="text-green-600" />}
                </p>
                <p className="text-xs text-gray-500">{i.d}</p>
              </div>
              <p className="text-sm font-semibold text-gray-900 tabular-nums">${i.t}</p>
            </li>
          ))}
        </ul>
        <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
          <span className="text-sm text-gray-500">Total</span>
          <span className="text-2xl font-bold text-gray-900 tabular-nums">$32.689</span>
        </div>
        <div className="px-4 pb-4 grid grid-cols-3 gap-2 text-xs font-medium">
          <span className="text-center py-2 rounded-lg bg-green-600 text-white">Efectivo</span>
          <span className="text-center py-2 rounded-lg bg-gray-100 text-gray-700">Tarjeta</span>
          <span className="text-center py-2 rounded-lg bg-gray-100 text-gray-700">Fiado</span>
        </div>
      </div>
    </div>
  )
}

function BotonWhatsApp({ texto = 'Escríbenos por WhatsApp', mensaje = MSG_INFO, className = '' }) {
  return (
    <a href={linkWhatsApp(mensaje)} target="_blank" rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold px-5 py-3 rounded-xl transition-colors ${className}`}>
      <MessageCircle size={18} /> {texto}
    </a>
  )
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-gray-900" onClick={alTocarWhatsApp('pagina')}>
      {/* Barra superior */}
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <a href="#inicio" className="flex items-center gap-2 font-bold text-lg">
            <span className="w-8 h-8 rounded-lg bg-green-600 flex items-center justify-center">
              <ShoppingCart size={16} className="text-white" />
            </span>
            ChacinPOS
          </a>
          <nav className="hidden md:flex items-center gap-6 text-sm text-gray-600">
            <a href="#funciones" className="hover:text-gray-900">Funciones</a>
            <a href="#precios" className="hover:text-gray-900">Precios</a>
            <a href="#preguntas" className="hover:text-gray-900">Preguntas</a>
          </nav>
          <Link to="/login"
            className="text-sm font-semibold text-green-700 border border-green-200 hover:bg-green-50 px-4 py-2 rounded-lg">
            Ingresar
          </Link>
        </div>
      </header>

      {/* Portada */}
      <section id="inicio" className="bg-gradient-to-b from-green-50 to-white">
        <div className="max-w-6xl mx-auto px-4 py-14 md:py-20 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="inline-block text-xs font-semibold text-green-800 bg-green-100 px-3 py-1 rounded-full mb-4">
              Hecho en Chile para el comercio de barrio
            </p>
            <h1 className="text-4xl md:text-5xl font-extrabold leading-tight tracking-tight">
              El punto de venta para <span className="text-green-700">carnicerías y almacenes</span>
            </h1>
            <p className="mt-5 text-lg text-gray-600 leading-relaxed">
              Vende rápido, lee las etiquetas de tu balanza, controla el fiado y cierra la caja sin descuadres.
              Todo desde el computador o la tablet que ya tienes.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <BotonDemo className="bg-green-600 hover:bg-green-700 text-white" />
              <BotonWhatsApp texto="Escríbenos" className="!bg-white !text-green-700 border border-green-200 hover:!bg-green-50" />
            </div>
            <p className="mt-4 text-sm text-gray-500">Prueba la demo sin registrarte · Primer mes gratis · Sin contrato</p>
          </div>
          <MockPOS />
        </div>
      </section>

      {/* Funciones */}
      <section id="funciones" className="max-w-6xl mx-auto px-4 py-16 md:py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight">Lo que tu negocio necesita, sin complicaciones</h2>
          <p className="mt-3 text-gray-600">
            Pensado para el mesón de una carnicería: productos por kilo, clientes que llevan fiado y caja con mucho efectivo.
          </p>
        </div>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FUNCIONES.map(({ icon: Icon, titulo, texto }) => (
            <div key={titulo} className="rounded-2xl border border-gray-100 p-5 hover:shadow-sm transition-shadow">
              <span className="w-10 h-10 rounded-xl bg-green-50 text-green-700 flex items-center justify-center">
                <Icon size={20} />
              </span>
              <h3 className="mt-4 font-semibold">{titulo}</h3>
              <p className="mt-1.5 text-sm text-gray-600 leading-relaxed">{texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Cómo empezar */}
      <section className="bg-gray-50 border-y border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold tracking-tight text-center">Empieza a vender en un día</h2>
          <ol className="mt-10 grid md:grid-cols-3 gap-6">
            {[
              ['Nos escribes', 'Por WhatsApp nos cuentas de tu negocio y creamos tu cuenta el mismo día.'],
              ['Cargamos tus productos', 'Desde tu lista en Excel o uno por uno. Configuramos tu balanza si tienes.'],
              ['Vendes', 'Te enseñamos a usarlo a ti y a tus cajeros. Quedamos disponibles para lo que necesites.'],
            ].map(([t, d], i) => (
              <li key={t} className="bg-white rounded-2xl border border-gray-100 p-6">
                <span className="w-8 h-8 rounded-full bg-green-600 text-white text-sm font-bold flex items-center justify-center">{i + 1}</span>
                <h3 className="mt-4 font-semibold">{t}</h3>
                <p className="mt-1.5 text-sm text-gray-600">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Precios */}
      <section id="precios" className="max-w-6xl mx-auto px-4 py-16 md:py-20">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight">Precios simples, mes a mes</h2>
          <p className="mt-3 text-gray-600">
            <span className="font-semibold text-green-700">Primer mes gratis</span> para los primeros 10 negocios. Sin contrato de permanencia.
          </p>
        </div>
        <div className="mt-10 grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {PLANES.map(plan => (
            <div key={plan.nombre}
              className={`relative rounded-2xl p-7 border ${plan.destacado ? 'border-green-600 shadow-lg' : 'border-gray-200'}`}>
              {plan.destacado && (
                <span className="absolute -top-3 left-7 text-xs font-semibold bg-green-600 text-white px-3 py-1 rounded-full">
                  Recomendado para carnicerías
                </span>
              )}
              <h3 className="text-xl font-bold">{plan.nombre}</h3>
              <p className="text-sm text-gray-500 mt-1">{plan.para}</p>
              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold tabular-nums">${plan.precio}</span>
                <span className="text-gray-500 text-sm">+ IVA / mes</span>
              </p>
              <ul className="mt-6 space-y-2.5">
                {plan.incluye.map(f => (
                  <li key={f} className="flex items-start gap-2 text-sm text-gray-700">
                    <Check size={16} className="text-green-600 mt-0.5 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <a href={linkWhatsApp(`Hola, me interesa el plan ${plan.nombre} de ChacinPOS.`)}
                target="_blank" rel="noopener noreferrer"
                className={`mt-7 w-full inline-flex items-center justify-center gap-2 font-semibold px-5 py-3 rounded-xl transition-colors ${
                  plan.destacado ? 'bg-green-600 hover:bg-green-700 text-white' : 'border border-gray-200 hover:bg-gray-50'}`}>
                <MessageCircle size={18} /> Quiero el plan {plan.nombre}
              </a>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
          <ShieldCheck size={16} className="text-green-600" /> Respaldo diario de tus datos incluido en todos los planes
        </p>
      </section>

      {/* Preguntas */}
      <section id="preguntas" className="bg-gray-50 border-y border-gray-100">
        <div className="max-w-3xl mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold tracking-tight text-center">Preguntas frecuentes</h2>
          <div className="mt-8 space-y-3">
            {PREGUNTAS.map(({ p, r }) => (
              <details key={p} className="group bg-white rounded-xl border border-gray-100 px-5 py-4">
                <summary className="flex items-center justify-between cursor-pointer list-none font-semibold">
                  {p}
                  <ChevronDown size={18} className="text-gray-400 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm text-gray-600 leading-relaxed">{r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Llamado final */}
      <section className="max-w-6xl mx-auto px-4 py-16 md:py-20">
        <div className="rounded-3xl bg-green-700 text-white px-6 py-12 md:px-12 text-center">
          <h2 className="text-3xl font-bold tracking-tight">¿Lo vemos funcionando en tu negocio?</h2>
          <p className="mt-3 text-green-50 max-w-xl mx-auto">
            Te mostramos ChacinPOS por videollamada o en tu local, sin compromiso.
          </p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
            <BotonDemo texto="Probar la demo ahora" className="bg-white text-green-800 hover:bg-green-50" />
            <a href={linkWhatsApp(MSG_DEMO)} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 border border-green-300 text-white hover:bg-green-600 font-semibold px-6 py-3 rounded-xl">
              <MessageCircle size={18} /> Pedir una demostración
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-gray-500">
          <p>© {new Date().getFullYear()} ChacinPOS · Concón, Chile</p>
          <div className="flex items-center gap-5">
            <a href={linkWhatsApp(MSG_INFO)} target="_blank" rel="noopener noreferrer" className="hover:text-gray-800">WhatsApp</a>
            <a href="mailto:josegregoriochacin@gmail.com" className="hover:text-gray-800">Correo</a>
            <Link to="/terminos" className="hover:text-gray-800">Términos</Link>
            <Link to="/privacidad" className="hover:text-gray-800">Privacidad</Link>
            <Link to="/login" className="hover:text-gray-800">Ingresar</Link>
          </div>
        </div>
      </footer>

      {/* Botón flotante de WhatsApp en celular */}
      <a href={linkWhatsApp(MSG_INFO)} target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp"
        className="md:hidden fixed bottom-4 right-4 z-30 w-14 h-14 rounded-full bg-green-600 shadow-lg flex items-center justify-center text-white">
        <MessageCircle size={24} />
      </a>
    </div>
  )
}
