/**
 * ? Autenticacion.js - Lógica de login y registro
 * @description Maneja formularios de autenticación
 * @version 1.0.0
 */

// =====================================================
// ? CLASE: ManejadorLogin
// ? Gestiona el inicio de sesión
// =====================================================

class ManejadorLogin {
  /**
   * * Constructor
   */
  constructor() {
    this.formulario = document.getElementById('formulario-login');
    this.campoCorreo = document.getElementById('correo');
    this.campoContrasena = document.getElementById('contrasena');
    this.urlApi = '/api/autenticacion/login';
    
    this.inicializar();
  }

  /**
   * * Inicializa eventos del formulario
   */
  inicializar() {
    if (!this.formulario) return;

    this.formulario.addEventListener('submit', (e) => this.manejarEnvio(e));
  }

  /**
   * * Muestra mensaje en el formulario
   * @param {string} mensaje - Texto del mensaje
   * @param {boolean} esError - Si es mensaje de error
   */
  mostrarMensaje(mensaje, esError = false) {
    // Remover mensaje anterior
    const anterior = this.formulario.querySelector('.mensaje');
    if (anterior) anterior.remove();

    const div = document.createElement('div');
    div.className = `mensaje ${esError ? 'mensaje--error' : 'mensaje--exito'}`;
    div.textContent = mensaje;
    
    this.formulario.insertBefore(div, this.formulario.firstChild);
  }

  /**
   * * Maneja el envío del formulario
   * @param {Event} evento - Evento submit
   */
  async manejarEnvio(evento) {
    evento.preventDefault();

    const boton = this.formulario.querySelector('button[type="submit"]');
    const textoOriginal = boton.textContent;
    
    // Deshabilitar botón
    boton.textContent = 'Ingresando...';
    boton.disabled = true;

    try {
      const respuesta = await fetch(this.urlApi, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          correo: this.campoCorreo.value,
          contrasena: this.campoContrasena.value
        })
      });

      const datos = await respuesta.json();

      if (respuesta.ok) {
        // Guardar sesión
        localStorage.setItem('token', datos.token);
        if (datos.datos) {
          localStorage.setItem('usuario', JSON.stringify(datos.datos));
        }
        
        this.mostrarMensaje('¡Inicio de sesión exitoso! Redirigiendo...');
        
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 1500);
      } else {
        this.mostrarMensaje(datos.mensaje || 'Error al iniciar sesión', true);
      }
    } catch (error) {
      console.error('❌ Error:', error);
      this.mostrarMensaje('Error de conexión. Intenta nuevamente.', true);
    } finally {
      boton.textContent = textoOriginal;
      boton.disabled = false;
    }
  }
}

// =====================================================
// ? CLASE: ManejadorRegistro
// ? Gestiona el registro de usuarios
// =====================================================

class ManejadorRegistro {
  /**
   * * Constructor
   */
  constructor() {
    this.formulario = document.getElementById('formulario-registro');
    this.campoNombre = document.getElementById('nombre');
    this.campoCorreo = document.getElementById('correo');
    this.campoContrasena = document.getElementById('contrasena');
    this.campoConfirmar = document.getElementById('confirmar');
    this.urlApi = '/api/autenticacion/registro';
    
    this.inicializar();
  }

  /**
   * * Inicializa eventos del formulario
   */
  inicializar() {
    if (!this.formulario) return;

    this.formulario.addEventListener('submit', (e) => this.manejarEnvio(e));
    
    // Validación en tiempo real
    if (this.campoConfirmar) {
      this.campoConfirmar.addEventListener('input', () => this.validarCoincidencia());
    }
    if (this.campoContrasena) {
      this.campoContrasena.addEventListener('input', () => this.validarFortaleza());
    }
    if (this.campoCorreo) {
      this.campoCorreo.addEventListener('input', () => this.validarCorreo());
    }
  }

  /**
   * * Valida formato de correo
   * @returns {boolean} Válido o no
   */
  validarCorreo() {
    const correo = this.campoCorreo.value;
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const valido = regex.test(correo);
    
    this.actualizarEstadoCampo(this.campoCorreo, valido, 'Correo electrónico inválido');
    return valido;
  }

  /**
   * * Valida fortaleza de contraseña
   * @returns {boolean} Válida o no
   */
  validarFortaleza() {
    const contrasena = this.campoContrasena.value;
    const valido = contrasena.length >= 6;
    
    this.actualizarEstadoCampo(this.campoContrasena, valido, 'Mínimo 6 caracteres');
    return valido;
  }

  /**
   * * Valida coincidencia de contraseñas
   * @returns {boolean} Coinciden o no
   */
  validarCoincidencia() {
    const contrasena = this.campoContrasena.value;
    const confirmar = this.campoConfirmar.value;
    const valido = contrasena === confirmar && confirmar.length > 0;
    
    this.actualizarEstadoCampo(this.campoConfirmar, valido, 'Las contraseñas no coinciden');
    return valido;
  }

  /**
   * * Actualiza estado visual del campo
   * @param {HTMLElement} campo - Campo a actualizar
   * @param {boolean} valido - Si es válido
   * @param {string} mensajeError - Mensaje de error
   */
  actualizarEstadoCampo(campo, valido, mensajeError) {
    // Remover error anterior
    const errorAnterior = campo.parentNode.querySelector('.formulario__error-texto');
    if (errorAnterior) errorAnterior.remove();

    campo.classList.remove('error', 'valido');

    if (!valido && campo.value.length > 0) {
      campo.classList.add('error');
      const span = document.createElement('span');
      span.className = 'formulario__error-texto';
      span.textContent = mensajeError;
      campo.parentNode.appendChild(span);
    } else if (valido) {
      campo.classList.add('valido');
    }
  }

  /**
   * * Valida todo el formulario
   * @returns {Array} Lista de errores
   */
  validarFormulario() {
    const errores = [];

    if (!this.campoNombre.value || this.campoNombre.value.trim().length < 2) {
      errores.push('El nombre debe tener al menos 2 caracteres');
    }

    if (!this.validarCorreo()) {
      errores.push('El correo electrónico no es válido');
    }

    if (!this.validarFortaleza()) {
      errores.push('La contraseña debe tener al menos 6 caracteres');
    }

    if (!this.validarCoincidencia()) {
      errores.push('Las contraseñas no coinciden');
    }

    return errores;
  }

  /**
   * * Muestra mensaje en el formulario
   * @param {string} mensaje - Texto del mensaje
   * @param {boolean} esError - Si es mensaje de error
   */
  mostrarMensaje(mensaje, esError = false) {
    const anterior = this.formulario.querySelector('.mensaje');
    if (anterior) anterior.remove();

    const div = document.createElement('div');
    div.className = `mensaje ${esError ? 'mensaje--error' : 'mensaje--exito'}`;
    div.textContent = mensaje;
    
    this.formulario.insertBefore(div, this.formulario.firstChild);
  }

  /**
   * * Maneja el envío del formulario
   * @param {Event} evento - Evento submit
   */
  async manejarEnvio(evento) {
    evento.preventDefault();

    // Validar
    const errores = this.validarFormulario();
    if (errores.length > 0) {
      this.mostrarMensaje(errores[0], true);
      return;
    }

    const boton = this.formulario.querySelector('button[type="submit"]');
    const textoOriginal = boton.textContent;
    
    boton.textContent = 'Registrando...';
    boton.disabled = true;

    try {
      const respuesta = await fetch(this.urlApi, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: this.campoNombre.value.trim(),
          correo: this.campoCorreo.value.toLowerCase().trim(),
          contrasena: this.campoContrasena.value
        })
      });

      const datos = await respuesta.json();

      if (respuesta.ok) {
        if (datos.token) {
          localStorage.setItem('token', datos.token);
        }
        if (datos.datos) {
          localStorage.setItem('usuario', JSON.stringify(datos.datos));
        }

        this.mostrarMensaje('¡Registro exitoso! Redirigiendo...');
        
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 2000);
      } else {
        this.mostrarMensaje(datos.mensaje || 'Error al registrar', true);
      }
    } catch (error) {
      console.error('❌ Error:', error);
      this.mostrarMensaje('Error de conexión. Intenta nuevamente.', true);
    } finally {
      boton.textContent = textoOriginal;
      boton.disabled = false;
    }
  }
}

// =====================================================
// ? INICIALIZACIÓN
// =====================================================

document.addEventListener('DOMContentLoaded', () => {
  // Detectar página actual
  const esLogin = document.getElementById('formulario-login');
  const esRegistro = document.getElementById('formulario-registro');

  if (esLogin) {
    window.manejadorLogin = new ManejadorLogin();
    console.log('✅ Página de login inicializada');
  }

  if (esRegistro) {
    window.manejadorRegistro = new ManejadorRegistro();
    console.log('✅ Página de registro inicializada');
  }
});
