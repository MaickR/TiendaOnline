/**
 * Registro.js - Lógica del formulario de registro
 * Maneja el registro de nuevos usuarios con validación
 */

// =====================================================
// Clase para manejar el Registro de Usuarios
// =====================================================
class RegistrationHandler {
  constructor() {
    this.form = document.querySelector('.form-container form');
    this.nameInput = document.getElementById('name');
    this.emailInput = document.getElementById('email');
    this.passwordInput = document.getElementById('password');
    this.confirmInput = document.getElementById('confirm');
    this.apiUrl = '/api/auth/register';
    
    this.init();
  }

  init() {
    if (this.form) {
      // Cambiar el atributo action
      this.form.removeAttribute('action');
      this.form.setAttribute('id', 'registerForm');
      
      this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    }

    // Validación en tiempo real
    if (this.confirmInput) {
      this.confirmInput.addEventListener('input', () => this.validatePasswordMatch());
    }

    if (this.passwordInput) {
      this.passwordInput.addEventListener('input', () => this.validatePasswordStrength());
    }

    if (this.emailInput) {
      this.emailInput.addEventListener('input', () => this.validateEmail());
    }
  }

  validateEmail() {
    const email = this.emailInput.value;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = emailRegex.test(email);
    
    this.setFieldState(this.emailInput, isValid, 'Correo electrónico inválido');
    return isValid;
  }

  validatePasswordStrength() {
    const password = this.passwordInput.value;
    const isValid = password.length >= 6;
    
    this.setFieldState(this.passwordInput, isValid, 'La contraseña debe tener al menos 6 caracteres');
    return isValid;
  }

  validatePasswordMatch() {
    const password = this.passwordInput.value;
    const confirm = this.confirmInput.value;
    const isValid = password === confirm && confirm.length > 0;
    
    this.setFieldState(this.confirmInput, isValid, 'Las contraseñas no coinciden');
    return isValid;
  }

  setFieldState(field, isValid, errorMessage) {
    // Remover mensaje de error anterior
    const existingError = field.parentNode.querySelector('.error-message');
    if (existingError) {
      existingError.remove();
    }

    if (!isValid && field.value.length > 0) {
      field.style.borderColor = '#e74c3c';
      const errorSpan = document.createElement('span');
      errorSpan.className = 'error-message';
      errorSpan.style.cssText = 'color: #e74c3c; font-size: 12px; display: block; margin-top: 5px;';
      errorSpan.textContent = errorMessage;
      field.parentNode.appendChild(errorSpan);
    } else if (isValid) {
      field.style.borderColor = '#9BCE21';
    } else {
      field.style.borderColor = '#ccc';
    }
  }

  validateForm() {
    const errors = [];

    if (!this.nameInput.value || this.nameInput.value.trim().length < 2) {
      errors.push('El nombre debe tener al menos 2 caracteres');
    }

    if (!this.validateEmail()) {
      errors.push('El correo electrónico no es válido');
    }

    if (!this.validatePasswordStrength()) {
      errors.push('La contraseña debe tener al menos 6 caracteres');
    }

    if (!this.validatePasswordMatch()) {
      errors.push('Las contraseñas no coinciden');
    }

    return errors;
  }

  showMessage(message, isError = false) {
    // Remover mensaje anterior
    const existingMsg = document.querySelector('.form-message');
    if (existingMsg) existingMsg.remove();

    const msgDiv = document.createElement('div');
    msgDiv.className = 'form-message';
    msgDiv.style.cssText = `
      padding: 15px;
      margin: 15px 0;
      border-radius: 8px;
      text-align: center;
      font-weight: 500;
      ${isError 
        ? 'background-color: #fee; color: #c00; border: 1px solid #fcc;' 
        : 'background-color: #efe; color: #060; border: 1px solid #cfc;'}
    `;
    msgDiv.textContent = message;
    
    this.form.insertBefore(msgDiv, this.form.firstChild);
  }

  async handleSubmit(e) {
    e.preventDefault();

    // Validar formulario
    const errors = this.validateForm();
    if (errors.length > 0) {
      this.showMessage(errors[0], true);
      return;
    }

    // Deshabilitar botón durante el envío
    const submitBtn = this.form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Registrando...';
    submitBtn.disabled = true;

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: this.nameInput.value.trim(),
          email: this.emailInput.value.toLowerCase().trim(),
          password: this.passwordInput.value
        })
      });

      const data = await response.json();

      if (response.ok) {
        // Guardar token y datos del usuario
        if (data.token) {
          localStorage.setItem('token', data.token);
        }
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
        }

        this.showMessage('¡Registro exitoso! Redirigiendo...');
        
        // Redirigir después de 2 segundos
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 2000);
      } else {
        this.showMessage(data.error || 'Error al registrar. Intenta nuevamente.', true);
      }
    } catch (error) {
      console.error('Error de registro:', error);
      this.showMessage('Error de conexión. Verifica tu conexión a internet.', true);
    } finally {
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
    }
  }
}

// =====================================================
// Inicialización cuando el DOM está listo
// =====================================================
document.addEventListener('DOMContentLoaded', () => {
  // Verificar si ya está logueado
  if (localStorage.getItem('token')) {
    // Redirigir al inicio si ya está logueado
    const urlParams = new URLSearchParams(window.location.search);
    if (!urlParams.get('force')) {
      // window.location.href = 'index.html';
    }
  }

  // Inicializar el manejador de registro
  window.registrationHandler = new RegistrationHandler();

  // Función toggle menu para móviles
  window.toggleMenu = function() {
    const nav = document.getElementById("navmenu");
    if (nav) {
      nav.classList.toggle("active");
    }
  };
});