/**
 * Login.js - Lógica del formulario de inicio de sesión
 * Maneja la autenticación de usuarios
 */

// =====================================================
// Clase para manejar el Login de Usuarios
// =====================================================
class LoginHandler {
  constructor() {
    this.form = document.getElementById('loginForm');
    this.emailInput = document.getElementById('email');
    this.passwordInput = document.getElementById('password');
    this.apiUrl = '/api/auth/login';
    
    this.init();
  }

  init() {
    // El formulario ya tiene el evento en el HTML inline
    // Pero vamos a asegurar que funcione correctamente
    if (this.form && !this.form.hasAttribute('data-initialized')) {
      this.form.setAttribute('data-initialized', 'true');
    }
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
    
    if (this.form) {
      this.form.insertBefore(msgDiv, this.form.firstChild);
    }
  }
}

// =====================================================
// Inicialización cuando el DOM está listo
// =====================================================
document.addEventListener('DOMContentLoaded', () => {
  // Verificar si ya está logueado
  if (localStorage.getItem('token')) {
    // Opcional: redirigir si ya está logueado
    // window.location.href = 'index.html';
  }

  // Inicializar el manejador de login
  window.loginHandler = new LoginHandler();

  // Función toggle menu para móviles
  window.toggleMenu = function() {
    const nav = document.getElementById("navmenu");
    if (nav) {
      nav.classList.toggle("active");
    }
  };
});