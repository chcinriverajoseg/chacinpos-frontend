import { Link } from 'react-router-dom'
import PaginaLegal, { Seccion, CORREO, WHATSAPP_TEXTO } from './PaginaLegal'

export default function Terminos() {
  return (
    <PaginaLegal titulo="Términos de servicio">
      <p className="text-gray-700 leading-relaxed">
        Estos términos explican las reglas para usar ChacinPOS. Están escritos en lenguaje simple. Si tienes
        dudas, escríbenos antes de contratar.
      </p>

      <Seccion titulo="1. Quiénes somos">
        <p>
          ChacinPOS es un sistema de punto de venta en internet para carnicerías, almacenes y comercios de barrio.
          Lo ofrece José Gregorio Chacín Rivera, con domicilio en Concón, Región de Valparaíso, Chile
          (en adelante, “ChacinPOS” o “nosotros”). El negocio que contrata el servicio es “el cliente”.
        </p>
      </Seccion>

      <Seccion titulo="2. Aceptación">
        <p>
          Al crear una cuenta, ingresar al sistema o pagar un plan, el cliente acepta estos términos y
          la <Link to="/privacidad" className="text-green-700 underline">Política de privacidad</Link>.
          Quien acepta declara tener facultades para hacerlo en nombre del negocio.
        </p>
      </Seccion>

      <Seccion titulo="3. Cuenta y usuarios">
        <ul className="list-disc pl-5 space-y-1">
          <li>Cada negocio tiene un usuario administrador, que puede crear usuarios para su equipo (cajeros, bodega).</li>
          <li>Cada persona debe usar su propio usuario. El cliente es responsable de cuidar las contraseñas y de lo que se haga con los usuarios de su negocio.</li>
          <li>Cuando alguien deja de trabajar en el negocio, el administrador debe desactivar su usuario.</li>
          <li>Si el cliente sospecha que alguien entró sin permiso, debe cambiar las contraseñas y avisarnos de inmediato.</li>
        </ul>
      </Seccion>

      <Seccion titulo="4. Planes, precios y pago">
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Plan Básico:</strong> $19.990 + IVA al mes. <strong>Plan Pro:</strong> $29.990 + IVA al mes. Lo que incluye cada plan se detalla en la página de inicio.</li>
          <li>El <strong>primer mes es gratis</strong>. Después, el pago es mensual y por adelantado, por transferencia u otro medio que acordemos.</li>
          <li>El sistema avisa al administrador desde 5 días antes del vencimiento.</li>
          <li>Si el pago no llega, hay <strong>5 días de gracia</strong>. Pasado ese plazo se bloquea el acceso, pero <strong>no se borra ningún dato</strong>. Al registrar el pago, el acceso vuelve de inmediato.</li>
          <li>Si cambiamos los precios, avisaremos con al menos 30 días de anticipación. El cambio se aplica desde el siguiente período de pago.</li>
        </ul>
      </Seccion>

      <Seccion titulo="5. Sin contrato de permanencia">
        <p>
          El cliente puede dejar de usar ChacinPOS cuando quiera, simplemente no renovando su plan o avisándonos.
          El mes ya pagado sigue disponible hasta su vencimiento y no se devuelve en forma proporcional, salvo que
          la ley disponga otra cosa. También puede cambiar de plan en cualquier momento.
        </p>
      </Seccion>

      <Seccion titulo="6. Los datos son del cliente">
        <ul className="list-disc pl-5 space-y-1">
          <li>Los productos, ventas, clientes, proveedores y demás información que el cliente registra son <strong>suyos</strong>. Nosotros solo los guardamos y procesamos para prestar el servicio.</li>
          <li>Si el cliente termina el servicio, puede pedirnos una copia de sus datos.</li>
          <li>Después del término, guardamos los datos por <strong>90 días</strong> por si el cliente vuelve, y luego los eliminamos. Las copias de respaldo se borran solas a los 30 días de hechas.</li>
        </ul>
      </Seccion>

      <Seccion titulo="7. Boletas, facturas e impuestos">
        <p>
          ChacinPOS es una herramienta para registrar ventas, controlar la caja y el inventario. El comprobante que
          imprime el sistema es un comprobante interno y <strong>no reemplaza a la boleta o factura</strong> ante el
          Servicio de Impuestos Internos (SII), salvo que el negocio tenga activa la emisión de documentos tributarios
          electrónicos a través de un proveedor autorizado.
        </p>
        <p>
          El cumplimiento de las obligaciones tributarias del negocio (emitir documentos, declarar y pagar impuestos)
          es responsabilidad del cliente.
        </p>
      </Seccion>

      <Seccion titulo="8. Uso permitido">
        <p>El cliente se compromete a no:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>usar ChacinPOS para actividades ilegales;</li>
          <li>intentar entrar a datos de otros negocios, ni a partes del sistema a las que no tiene acceso;</li>
          <li>sobrecargar el sistema a propósito, copiarlo o revenderlo sin nuestra autorización.</li>
        </ul>
        <p>Si esto ocurre, podemos suspender la cuenta, avisando al cliente.</p>
      </Seccion>

      <Seccion titulo="9. Funcionamiento y respaldos">
        <ul className="list-disc pl-5 space-y-1">
          <li>Hacemos todo lo razonable para que ChacinPOS funcione siempre, pero puede haber interrupciones por mantenimiento, fallas de internet o de los proveedores de servidores.</li>
          <li>ChacinPOS necesita conexión a internet para registrar ventas.</li>
          <li>Hacemos una copia de respaldo cifrada de la base de datos todos los días.</li>
          <li>Podemos mejorar o cambiar funciones del sistema. Si un cambio quita algo importante de un plan pagado, avisaremos antes.</li>
        </ul>
      </Seccion>

      <Seccion titulo="10. Responsabilidad">
        <p>
          ChacinPOS calcula totales, vueltos, stock y reportes con los datos que el negocio ingresa. No respondemos por
          errores causados por datos mal ingresados, por diferencias de caja, ni por pérdidas indirectas como ventas
          perdidas o lucro cesante. En cualquier caso, nuestra responsabilidad total se limita al monto que el cliente
          pagó por el servicio en los últimos 3 meses, salvo lo que la ley establezca de forma obligatoria.
        </p>
      </Seccion>

      <Seccion titulo="11. La demo">
        <p>
          La demo de la página de inicio es una carnicería de ejemplo con datos inventados. Cualquier persona puede
          usarla y sus datos se reinician solos cada pocas horas, por lo que no se debe ingresar información real en ella.
        </p>
      </Seccion>

      <Seccion titulo="12. Cambios a estos términos">
        <p>
          Podemos actualizar estos términos. Si el cambio es importante, avisaremos al administrador de cada negocio
          con al menos 15 días de anticipación. Seguir usando ChacinPOS después de esa fecha significa aceptar los
          nuevos términos.
        </p>
      </Seccion>

      <Seccion titulo="13. Ley aplicable">
        <p>
          Estos términos se rigen por las leyes de Chile. Cualquier diferencia la intentaremos resolver primero
          conversando. Si no es posible, será conocida por los tribunales competentes de la Región de Valparaíso,
          sin perjuicio de los derechos que la ley entrega a las micro y pequeñas empresas como consumidoras.
        </p>
      </Seccion>

      <Seccion titulo="14. Contacto">
        <p>
          Correo: <a href={`mailto:${CORREO}`} className="text-green-700 underline">{CORREO}</a> ·
          WhatsApp: {WHATSAPP_TEXTO}
        </p>
      </Seccion>
    </PaginaLegal>
  )
}
