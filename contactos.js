/**
 * Contactos.js - Lógica de la página de contactos
 * Maneja el formulario de contacto y envío de mensajes
 */

// =====================================================
// Clase para manejar el Formulario de Contacto
// =====================================================
class ContactFormHandler {
  constructor() {
    this.form = document.querySelector('.contact-form form');
    this.init();
  }

  init() {
    if (this.form) {
      this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    }

    // Agregar evento para carrito
    this.initCart();
  }

  initCart() {
    const listElement = document.querySelector('#lista-carrito tbody');
    const vaciarBtn = document.getElementById('vaciar-carrito');

    if (listElement) {
      this.renderCart(listElement);
    }

    if (vaciarBtn) {
      vaciarBtn.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.setItem('carrito', '[]');
        if (listElement) {
          this.renderCart(listElement);
        }
      });
    }

    // Evento eliminar del carrito
    const carritoElement = document.getElementById('carrito');
    if (carritoElement) {
      carritoElement.addEventListener('click', (e) => {
        if (e.target.classList.contains('borrar-elemento')) {
          e.preventDefault();
          const id = e.target.getAttribute('data-id');
          let items = this.getCart();
          items = items.filter(item => item.id !== id);
          localStorage.setItem('carrito', JSON.stringify(items));
          if (listElement) {
            this.renderCart(listElement);
          }
        }
      });
    }
  }

  getCart() {
    const cart = localStorage.getItem('carrito');
    return cart ? JSON.parse(cart) : [];
  }

  renderCart(listElement) {
    const items = this.getCart();
    listElement.innerHTML = '';

    if (items.length === 0) {
      listElement.innerHTML = `
        <tr><td colspan="4" style="text-align: center;">El carrito está vacío</td></tr>
      `;
      return;
    }

    items.forEach(item => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td><img src="${item.imagen}" width="60" height="60" style="object-fit: cover;"></td>
        <td>${item.titulo} ${item.quantity > 1 ? `(x${item.quantity})` : ''}</td>
        <td>${item.precio}</td>
        <td><a href="#" class="borrar-elemento" data-id="${item.id}">X</a></td>
      `;
      listElement.appendChild(row);
    });

    // Total
    const total = items.reduce((sum, item) => {
      const price = parseFloat(item.precio.replace(/[^0-9.-]+/g, ''));
      return sum + (price * (item.quantity || 1));
    }, 0);

    const totalRow = document.createElement('tr');
    totalRow.innerHTML = `
      <td colspan="2"><strong>Total:</strong></td>
      <td colspan="2"><strong>$${total.toLocaleString()}</strong></td>
    `;
    listElement.appendChild(totalRow);
  }

  showMessage(message, isError = false) {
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

  validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  }

  handleSubmit(e) {
    e.preventDefault();

    const formData = new FormData(this.form);
    const nombre = formData.get('nombre')?.trim() || this.form.querySelector('input[type="text"]')?.value.trim();
    const email = formData.get('email')?.trim() || this.form.querySelector('input[type="email"]')?.value.trim();
    const telefono = formData.get('telefono')?.trim() || '';
    const mensaje = formData.get('mensaje')?.trim() || this.form.querySelector('textarea')?.value.trim();

    // Validaciones
    if (!nombre || nombre.length < 2) {
      this.showMessage('Por favor, ingresa tu nombre completo', true);
      return;
    }

    if (!email || !this.validateEmail(email)) {
      this.showMessage('Por favor, ingresa un email válido', true);
      return;
    }

    if (!mensaje || mensaje.length < 10) {
      this.showMessage('El mensaje debe tener al menos 10 caracteres', true);
      return;
    }

    // Simular envío (en producción, esto sería una llamada API)
    const submitBtn = this.form.querySelector('button, input[type="submit"]');
    const originalText = submitBtn?.textContent || submitBtn?.value;
    
    if (submitBtn) {
      if (submitBtn.tagName === 'BUTTON') {
        submitBtn.textContent = 'Enviando...';
      } else {
        submitBtn.value = 'Enviando...';
      }
      submitBtn.disabled = true;
    }

    // Simular delay de envío
    setTimeout(() => {
      this.showMessage('¡Mensaje enviado correctamente! Te contactaremos pronto.');
      this.form.reset();
      
      if (submitBtn) {
        if (submitBtn.tagName === 'BUTTON') {
          submitBtn.textContent = originalText;
        } else {
          submitBtn.value = originalText;
        }
        submitBtn.disabled = false;
      }
    }, 1500);
  }
}

// =====================================================
// Clase para manejar el mapa
// =====================================================
class MapHandler {
  constructor() {
    this.mapContainer = document.querySelector('.map, #map, .mapa');
    this.init();
  }

  init() {
    // El mapa ya está integrado vía iframe en el HTML
    // Esta clase puede manejar interacciones adicionales si es necesario
  }
}

// =====================================================
// Inicialización cuando el DOM está listo
// =====================================================
document.addEventListener('DOMContentLoaded', () => {
  window.contactHandler = new ContactFormHandler();
  window.mapHandler = new MapHandler();

  // Toggle menu para móviles
  window.toggleMenu = function() {
    const nav = document.getElementById("navmenu");
    if (nav) {
      nav.classList.toggle("active");
    }
  };
});