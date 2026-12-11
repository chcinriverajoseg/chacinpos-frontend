import { Link } from 'react-router-dom'
import PaginaLegal, { Seccion, CORREO, WHATSAPP_TEXTO } from './PaginaLegal'

export default function Privacidad() {
  return (
    <PaginaLegal titulo="Política de privacidad">
      <p className="text-gray-700 leading-relaxed">
        Esta política explica qué datos personales trata ChacinPOS, para qué, dónde se guardan y cómo puedes ejercer
        tus derechos. Se basa en la Ley N° 19.628 sobre protección de datos personales y sus modificaciones.
      </p>

      <Seccion titulo="1. Responsable">
        <p>
          José Gregorio Chacín Rivera, a cargo de ChacinPOS, con domicilio en Concón, Región de Valparaíso, Chile.
          Contacto: <a href={`mailto:${CORREO}`} className="text-green-700 underline">{CORREO}</a> · WhatsApp {WHATSAPP_TEXTO}.
        </p>
      </Seccion>

      <Seccion titulo="2. Dos tipos de datos">
        <p><strong>a) Datos de quienes usan ChacinPOS.</strong> Son los datos del dueño del negocio y de sus usuarios (administradores, cajeros, bodega). De estos datos, ChacinPOS es el responsable.</p>
        <p>
          <strong>b) Datos que cada negocio registra sobre sus propios clientes y proveedores</strong> (por ejemplo,
          nombre, RUT, teléfono o saldo de fiado). De estos datos, el responsable es el negocio. ChacinPOS solo los
          guarda y procesa por encargo del negocio, para prestarle el servicio, y no los usa para nada más.
        </p>
      </Seccion>

      <Seccion titulo="3. Qué datos tratamos">
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>De la cuenta:</strong> nombre, correo, teléfono, nombre y RUT del negocio, rol de cada usuario. Las contraseñas se guardan cifradas: nadie puede leerlas, ni siquiera nosotros.</li>
          <li><strong>De la operación del negocio:</strong> productos, ventas, pagos, caja, compras, clientes y proveedores que el negocio ingresa.</li>
          <li><strong>Técnicos y de seguridad:</strong> fecha y hora de ingreso, dirección IP de los intentos de inicio de sesión (para bloquear ataques) y registros de errores del servidor.</li>
          <li><strong>De pago del servicio:</strong> fechas y montos pagados por cada negocio. No guardamos datos de tarjetas ni cuentas bancarias.</li>
        </ul>
      </Seccion>

      <Seccion titulo="4. Para qué los usamos">
        <ul className="list-disc pl-5 space-y-1">
          <li>Prestar el servicio: que el negocio pueda vender, ver sus reportes y administrar su equipo.</li>
          <li>Dar soporte cuando el cliente lo pide.</li>
          <li>Cobrar el plan y avisar vencimientos.</li>
          <li>Proteger el sistema: detectar accesos no autorizados y corregir errores.</li>
          <li>Avisar cambios importantes del servicio o de estas reglas.</li>
        </ul>
        <p><strong>No vendemos, arrendamos ni compartimos datos personales con terceros para publicidad.</strong></p>
      </Seccion>

      <Seccion titulo="5. Dónde se guardan">
        <p>Para funcionar, ChacinPOS usa estos proveedores de infraestructura:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Supabase:</strong> base de datos, con servidores en Canadá.</li>
          <li><strong>Render:</strong> servidor donde corre el sistema.</li>
          <li><strong>Vercel:</strong> publica la página y la aplicación, y cuenta las visitas a la página de inicio de forma anónima.</li>
          <li><strong>GitHub:</strong> guarda las copias de respaldo diarias, cifradas.</li>
        </ul>
        <p>
          Esto significa que los datos se almacenan en servidores fuera de Chile. Estos proveedores solo guardan y
          procesan la información para que ChacinPOS funcione, bajo sus propias medidas de seguridad.
        </p>
      </Seccion>

      <Seccion titulo="6. Cómo los protegemos">
        <ul className="list-disc pl-5 space-y-1">
          <li>Toda la comunicación viaja cifrada (HTTPS).</li>
          <li>Cada negocio solo puede ver sus propios datos: la base de datos separa la información de cada negocio.</li>
          <li>Las contraseñas se guardan cifradas y las sesiones se cierran solas después de unas horas.</li>
          <li>Se limitan los intentos fallidos de inicio de sesión.</li>
          <li>Las copias de respaldo diarias están cifradas y se borran solas a los 30 días.</li>
        </ul>
        <p>Si ocurriera un incidente de seguridad que afecte datos personales, avisaremos a los negocios afectados.</p>
      </Seccion>

      <Seccion titulo="7. Cuánto tiempo los guardamos">
        <p>
          Mientras el negocio use ChacinPOS. Si deja el servicio, guardamos sus datos 90 días por si vuelve, y luego los
          eliminamos (las copias de respaldo se borran a los 30 días de hechas). Podemos conservar los registros de
          pagos del servicio el tiempo que exija la ley tributaria.
        </p>
      </Seccion>

      <Seccion titulo="8. Tus derechos">
        <p>
          Puedes pedir <strong>acceso</strong> a tus datos, su <strong>corrección</strong>, su <strong>eliminación</strong>,
          oponerte a un tratamiento o pedir una copia para llevarla a otro servicio. Escríbenos
          a <a href={`mailto:${CORREO}`} className="text-green-700 underline">{CORREO}</a> indicando qué necesitas; te
          responderemos dentro de los plazos que establece la ley.
        </p>
        <p>
          Si eres cliente de un negocio que usa ChacinPOS y quieres consultar o borrar tus datos (por ejemplo, tu cuenta
          de fiado), dirígete primero a ese negocio, que es el responsable de esos datos. Nosotros le ayudaremos a cumplir.
        </p>
      </Seccion>

      <Seccion titulo="9. Navegador y cookies">
        <p>
          ChacinPOS no usa cookies de publicidad ni de seguimiento. El navegador guarda solo lo necesario para mantener
          la sesión abierta y algunas preferencias (por ejemplo, el ancho del ticket). Al cerrar sesión, se borran los
          datos de la sesión.
        </p>
        <p>
          Para saber cuántas personas visitan la página de inicio, usamos Vercel Web Analytics, que cuenta visitas de forma
          anónima y sin cookies, y solo en las páginas públicas (inicio, ingreso, términos y privacidad), nunca dentro del
          sistema de cada negocio. También contamos cuántas veces se abre la demo y cuántas veces se toca el botón de
          WhatsApp, sin guardar quién fue.
        </p>
      </Seccion>

      <Seccion titulo="10. Menores de edad">
        <p>ChacinPOS es un servicio para negocios. No está dirigido a menores de edad.</p>
      </Seccion>

      <Seccion titulo="11. Cambios a esta política">
        <p>
          Si cambiamos esta política, actualizaremos la fecha de arriba y, si el cambio es importante, avisaremos a los
          administradores de cada negocio. Revisa también los <Link to="/terminos" className="text-green-700 underline">Términos de servicio</Link>.
        </p>
      </Seccion>
    </PaginaLegal>
  )
}
