import { useMemo, useState } from 'react'
import { Search, ChevronDown, ShoppingCart, DollarSign, Package, Users, WifiOff, Settings, MessageCircle, HelpCircle, Sparkles } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { linkWhatsApp } from '../../utils/plan'

// Preguntas frecuentes. "admin: true" = solo lo puede hacer el administrador (se avisa en la respuesta).
const SECCIONES = [
  {
    id: 'ventas', titulo: 'Ventas', icono: ShoppingCart,
    preguntas: [
      { p: '¿Cómo hago una venta?',
        r: 'Entra a Punto de venta. Toca los productos, búscalos por nombre o escanea el código de barras. Revisa el pedido a la derecha (en el celular, con "Ver pedido") y presiona Cobrar.' },
      { p: '¿Cómo vendo un producto por kilo o por gramos?',
        r: 'Al tocar un producto por kilo, el sistema te pide la cantidad: escribe los kilos (por ejemplo 1,25). Los productos por peso se venden en gramos. Si usas balanza con etiqueta, escanea la etiqueta y el peso se carga solo (plan Pro).' },
      { p: '¿Cómo cobro con dos medios de pago?',
        r: 'En la ventana de cobro elige "Mixto" y reparte el total entre efectivo, tarjeta o transferencia. El sistema no deja cobrar si los montos no suman el total.' },
      { p: '¿Por qué el total en efectivo es distinto?',
        r: 'Por la Ley de Redondeo (20.956), los pagos en efectivo se redondean a la decena más cercana. Con tarjeta o transferencia se cobra el monto exacto. El sistema lo calcula solo, junto con el vuelto.' },
      { p: '¿Cómo aplico un descuento?',
        r: 'En el pedido, usa el ícono de etiqueta en cada producto o "Agregar descuento general". El cajero tiene un descuento máximo que define el administrador en Configuración; el administrador no tiene tope.' },
      { p: '¿Cómo anulo una venta?',
        r: 'En Reportes, busca la venta en el historial y presiona Anular. Debes escribir el motivo. El stock vuelve al inventario y la venta queda marcada como anulada. Solo se pueden anular ventas de un turno que sigue abierto; para las demás, usa Devolver.', admin: true },
      { p: 'Un cliente devolvió un producto, ¿qué hago?',
        r: 'En Reportes, busca la venta y presiona Devolver. Elige qué productos y cuánto devuelve (puede ser una parte), cómo le devuelves el dinero y el motivo. El stock vuelve al inventario (puedes desmarcarlo si el producto viene dañado) y se genera una nota de crédito. Si devuelves en efectivo, sale de tu caja y se descuenta en el cierre.', admin: true },
      { p: '¿Dónde veo mis boletas, facturas y notas de crédito?',
        r: 'En el menú Documentos. Puedes filtrar por tipo y fecha, y buscar por número, folio de venta, cliente o RUT. Por ahora son comprobantes internos: cuando se conecte la boleta electrónica, se enviarán al SII.', admin: true },
      { p: '¿Cómo vuelvo a imprimir un ticket?',
        r: 'En Reportes, busca la venta en el historial y usa el botón de imprimir. El ticket sale marcado como COPIA.' },
      { p: 'El ticket sale muy ancho o muy angosto',
        r: 'Después de cobrar, en la ventana del comprobante, elige el ancho de tu impresora: 58 mm u 80 mm. Queda guardado en ese equipo.' },
    ],
  },
  {
    id: 'caja', titulo: 'Caja', icono: DollarSign,
    preguntas: [
      { p: '¿Cómo abro la caja?',
        r: 'Entra a Caja, escribe cuánto efectivo hay al empezar (el fondo inicial) y presiona Abrir caja. Sin caja abierta no se puede vender.' },
      { p: 'Saqué plata de la caja para pagar algo',
        r: 'En Caja usa "Retiro o ingreso de efectivo" y elige el motivo (pago a proveedor, retiro del dueño, etc.). Así el cierre cuadra.' },
      { p: '¿Cómo cierro la caja?',
        r: 'En Caja, cuenta los billetes y monedas e ingresa cuántos hay de cada uno. El sistema compara lo contado con lo que debería haber y muestra la diferencia. Luego presiona Cerrar caja.' },
      { p: 'Al cerrar me aparece una diferencia',
        r: 'Revisa si hubo un retiro sin registrar, un vuelto mal entregado o una venta cobrada con un medio distinto al que se marcó. Puedes ver el detalle de las ventas del turno en Reportes.' },
    ],
  },
  {
    id: 'inventario', titulo: 'Inventario', icono: Package,
    preguntas: [
      { p: '¿Cómo agrego un producto?',
        r: 'En Inventario presiona Nuevo producto. Indica nombre, precio, costo, stock y si se vende por unidad, por kilo o por peso (gramos). El costo sirve para calcular tu utilidad.', admin: true },
      { p: 'Tengo muchos productos, ¿los tengo que cargar uno por uno?',
        r: 'No. En Inventario usa "Importar Excel": descarga la plantilla, llénala con una fila por producto y súbela. Antes de importar puedes revisar lo que se va a cargar.', admin: true },
      { p: '¿Cómo corrijo el stock?',
        r: 'En Inventario, abre el producto y usa "Ajuste por conteo" para dejar el stock según lo que contaste. Si algo se perdió o venció, usa "Registrar merma" (plan Pro).' },
      { p: '¿Cuándo me avisa que algo se está acabando?',
        r: 'Cada producto tiene un "stock mínimo". Cuando el stock llega a ese número aparece la alerta arriba en la pantalla y en el menú de Inventario.' },
      { p: '¿Cómo registro la mercadería que me llega?',
        r: 'En Compras registra la factura o guía del proveedor con los productos y cantidades. El stock sube solo.' },
    ],
  },
  {
    id: 'clientes', titulo: 'Clientes y crédito', icono: Users,
    preguntas: [
      { p: '¿Cómo le vendo fiado a un cliente?',
        r: 'Primero crea el cliente en Clientes con su límite de crédito. Al cobrar, elige "Fiado" y selecciona al cliente. El sistema no deja pasar el límite. (Plan Pro)' },
      { p: 'Un cliente me pagó lo que debía',
        r: 'En Clientes, abre la cuenta del cliente y usa "Registrar abono". El saldo baja al tiro y el abono aparece en los reportes.' },
    ],
  },
  {
    id: 'pro', titulo: 'Plan Pro', icono: Sparkles,
    preguntas: [
      { p: '¿Cómo vendo con precio mayorista?',
        r: 'Crea la lista en Listas de precios (por ejemplo "Mayorista") y pon el precio de cada producto, o usa "Menos a todos" para bajar todos un %. En el punto de venta, elige la lista arriba del pedido antes de cobrar. También puedes asignarle una lista a un cliente en Clientes.', admin: true },
      { p: '¿Cómo creo un 3x2 u otra promoción?',
        r: 'En Promociones toca Nueva y elige el tipo: lleva N paga M, 2ª unidad con descuento o precio por cantidad. Se aplica sola en el punto de venta cuando el pedido cumple la condición, y se ve en morado en el pedido.', admin: true },
      { p: '¿Cómo hago una cotización?',
        r: 'Arma el pedido en el punto de venta y toca "Guardar como cotización". Puedes imprimirla o guardarla en PDF para enviarla. Cuando el cliente acepte, en Cotizaciones toca Cobrar: el pedido se carga en el punto de venta y al cobrar queda como vendida.' },
      { p: '¿Cómo registro una entrega a domicilio?',
        r: 'En Reportes, en la venta, toca Despacho; o en Despachos toca Nuevo y escribe el folio de la venta. Indica dirección, fecha y quién recibe. Luego márcalo En camino y Entregado. Se genera una guía de despacho interna.' },
      { p: '¿Qué es el ticket de cambio?',
        r: 'Es un ticket con los productos pero sin precios, para regalos. En Reportes toca Cambio en la venta. Dice hasta qué fecha se puede cambiar (30 días).' },
    ],
  },
  {
    id: 'internet', titulo: 'Sin internet', icono: WifiOff,
    preguntas: [
      { p: 'Se cortó el internet, ¿puedo seguir vendiendo?',
        r: 'Sí. Aparece una barra avisando que estás sin conexión. Las ventas se guardan en el equipo y se envían solas cuando vuelve internet.' },
      { p: '¿Qué cuidado debo tener sin conexión?',
        r: 'No borres los datos del navegador ni cambies de equipo hasta que las ventas pendientes se hayan enviado. La barra te muestra cuántas quedan por enviar.' },
      { p: 'Una venta hecha sin internet quedó con error',
        r: 'Pasa si, por ejemplo, otro equipo vendió el último producto mientras estabas sin conexión. La barra te muestra la venta: puedes reintentarla o quitarla.' },
    ],
  },
  {
    id: 'cuenta', titulo: 'Cuenta y usuarios', icono: Settings,
    preguntas: [
      { p: '¿Qué datos necesito para hacer una factura?',
        r: 'El RUT, la razón social, el giro, la dirección y la comuna del cliente. Guárdalos en Clientes para no escribirlos cada vez.' },
      { p: '¿Cómo creo un usuario para mi cajero?',
        r: 'En Usuarios presiona Nuevo usuario y elige el rol. El cajero solo ve Punto de venta, Caja y Clientes; bodega solo ve Inventario, Compras y Alertas.', admin: true },
      { p: '¿Cómo cambio mi contraseña?',
        r: 'Abre el menú lateral y presiona el ícono de llave, al lado de tu nombre.' },
      { p: '¿Cómo cambio el nombre, RUT o dirección del ticket?',
        r: 'En Configuración, completa los datos del negocio y guarda. También puedes escribir un mensaje que sale al final del ticket.', admin: true },
      { p: '¿Puedo usarlo en el celular o la tablet?',
        r: 'Sí. Entra desde el navegador del equipo con tu mismo correo y contraseña. No hay que instalar nada.' },
      { p: '¿Cuándo vence mi plan?',
        r: 'Cinco días antes del vencimiento aparece un aviso arriba de la pantalla con el botón para renovar por WhatsApp.', admin: true },
    ],
  },
]

const sinTildes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function Ayuda() {
  const { negocio } = useStore()
  const [busqueda, setBusqueda] = useState('')
  const [abierta, setAbierta] = useState(null)   // "seccion-indice"

  const filtradas = useMemo(() => {
    const q = sinTildes(busqueda.trim())
    if (!q) return SECCIONES
    return SECCIONES
      .map(s => ({ ...s, preguntas: s.preguntas.filter(x => sinTildes(x.p + ' ' + x.r).includes(q)) }))
      .filter(s => s.preguntas.length)
  }, [busqueda])

  const total = filtradas.reduce((n, s) => n + s.preguntas.length, 0)
  const whatsapp = linkWhatsApp(`Hola, necesito ayuda con ChacinPOS (${negocio?.nombre || 'mi negocio'}).`)

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-1">
        <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center">
          <HelpCircle size={18} className="text-green-600"/>
        </div>
        <h1 className="text-lg font-semibold text-gray-900">Ayuda</h1>
      </div>
      <p className="text-sm text-gray-500 mb-5">Respuestas rápidas a las dudas más comunes.</p>

      <div className="relative mb-5">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
        <input value={busqueda} onChange={e => { setBusqueda(e.target.value); setAbierta(null) }}
          placeholder="Busca tu duda: anular, caja, fiado, kilo…"
          className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500"/>
      </div>

      {total === 0 && (
        <p className="text-sm text-gray-500 bg-white border border-gray-100 rounded-xl p-4 mb-5">
          No encontramos nada con "{busqueda}". Prueba con otra palabra o escríbenos por WhatsApp.
        </p>
      )}

      <div className="space-y-5">
        {filtradas.map(({ id, titulo, icono: Icono, preguntas }) => (
          <section key={id}>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
              <Icono size={16} className="text-green-600"/>{titulo}
            </h2>
            <div className="bg-white border border-gray-100 rounded-xl divide-y divide-gray-100">
              {preguntas.map((x, i) => {
                const clave = `${id}-${i}`
                const abiertaAqui = abierta === clave || (busqueda.trim() && total <= 3)
                return (
                  <div key={clave}>
                    <button onClick={() => setAbierta(abierta === clave ? null : clave)}
                      className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm text-gray-900 hover:bg-gray-50">
                      <span className="flex-1 font-medium">{x.p}</span>
                      <ChevronDown size={16} className={`text-gray-400 flex-shrink-0 transition-transform ${abiertaAqui ? 'rotate-180' : ''}`}/>
                    </button>
                    {abiertaAqui && (
                      <div className="px-4 pb-4 -mt-1 text-sm text-gray-600 leading-relaxed">
                        {x.r}
                        {x.admin && <span className="block mt-2 text-xs text-gray-400">Solo el administrador puede hacerlo.</span>}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-6 bg-green-50 border border-green-100 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <p className="text-sm font-semibold text-green-900">¿No encontraste tu respuesta?</p>
          <p className="text-xs text-green-800 mt-0.5">Escríbenos por WhatsApp. Respondemos durante el día; si se corta internet, puedes seguir vendiendo mientras tanto.</p>
        </div>
        <a href={whatsapp} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700">
          <MessageCircle size={16}/> Escribir por WhatsApp
        </a>
      </div>
    </div>
  )
}
