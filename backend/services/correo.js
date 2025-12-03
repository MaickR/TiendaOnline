/**
 * ? Servicio de Correo Electrónico
 * @description Maneja el envío de correos electrónicos transaccionales
 * @version 1.0.0
 */

class ServicioCorreo {
  constructor() {
    // * Configuración simulada (en producción usaría nodemailer)
    this.configuracion = {
      host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
      port: process.env.SMTP_PORT || 2525,
      user: process.env.SMTP_USER || 'usuario_prueba',
      pass: process.env.SMTP_PASS || 'clave_prueba'
    };
  }

  /**
   * ? Enviar correo genérico
   * @param {string} destinatario - Correo del destinatario
   * @param {string} asunto - Asunto del correo
   * @param {string} contenido - Contenido HTML del correo
   * @returns {Promise<boolean>}
   */
  async enviar(destinatario, asunto, contenido) {
    // * Simulación de envío de correo
    console.log('');
    console.log('📧 ===================================================');
    console.log('📧 SIMULACIÓN DE ENVÍO DE CORREO');
    console.log('📧 ===================================================');
    console.log(`📧 Para:    ${destinatario}`);
    console.log(`📧 Asunto:  ${asunto}`);
    console.log('📧 ---------------------------------------------------');
    console.log('📧 Contenido:');
    console.log(contenido.replace(/<[^>]*>/g, ' ')); // * Mostrar solo texto plano en consola
    console.log('📧 ===================================================');
    console.log('');

    return true;
  }

  /**
   * ? Enviar correo de bienvenida
   * @param {string} nombre - Nombre del usuario
   * @param {string} correo - Correo del usuario
   */
  async enviarBienvenida(nombre, correo) {
    const asunto = '¡Bienvenido a Super Tienda!';
    const contenido = `
      <h1>¡Hola ${nombre}!</h1>
      <p>Gracias por registrarte en <strong>Super Tienda</strong>.</p>
      <p>Estamos emocionados de tenerte con nosotros. Ahora puedes:</p>
      <ul>
        <li>Explorar nuestro catálogo de productos</li>
        <li>Realizar compras seguras</li>
        <li>Dejar reseñas y valoraciones</li>
      </ul>
      <p>Si tienes alguna duda, contáctanos.</p>
      <br>
      <p>Atentamente,<br>El equipo de Super Tienda</p>
    `;

    return this.enviar(correo, asunto, contenido);
  }

  /**
   * ? Enviar confirmación de compra
   * @param {string} correo - Correo del usuario
   * @param {Object} orden - Datos de la orden
   */
  async enviarConfirmacionCompra(correo, orden) {
    const asunto = `Confirmación de Orden #${orden.id}`;
    const contenido = `
      <h1>¡Gracias por tu compra!</h1>
      <p>Tu orden #${orden.id} ha sido recibida y está siendo procesada.</p>
      <p><strong>Total:</strong> $${orden.total}</p>
      <p>Te notificaremos cuando sea enviada.</p>
    `;

    return this.enviar(correo, asunto, contenido);
  }
}

module.exports = new ServicioCorreo();
