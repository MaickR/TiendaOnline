/**
 * Pagos.js - Lógica de la página de métodos de pago
 * Maneja el proceso de pago y checkout
 */

// =====================================================
// Clase para manejar el Proceso de Pago
// =====================================================
class PaymentHandler {
  constructor() {
    this.form = document.querySelector('.pagos form');
    this.apiUrl = '/api/orders';
    this.init();
  }

  init() {
    if (this.form) {
      this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    }

    // Inicializar carrito
    this.initCart();

    // Verificar si el usuario está autenticado
    this.checkAuth();
  }

  isLoggedIn() {
    return !!localStorage.getItem('token');
  }

  getToken() {
    return localStorage.getItem('token');
  }

  getCart() {
    const cart = localStorage.getItem('carrito');
    return cart ? JSON.parse(cart) : [];
  }

  checkAuth() {
    if (!this.isLoggedIn()) {
      this.showMessage('Debes iniciar sesión para realizar compras', true);
      const submitBtn = this.form?.querySelector('button');
      if (submitBtn) {
        submitBtn.textContent = 'Iniciar Sesión para Comprar';
        submitBtn.onclick = (e) => {
          e.preventDefault();
          window.location.href = 'login.html';
        };
      }
    }
  }

  initCart() {
    const listElement = document.querySelector('#lista-carrito tbody');
    const vaciarBtn = document.getElementById('vaciar-carrito');
    const cart = this.getCart();

    if (listElement) {
      this.renderCart(listElement, cart);
    }

    if (vaciarBtn) {
      vaciarBtn.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.setItem('carrito', '[]');
        if (listElement) {
          this.renderCart(listElement, []);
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
            this.renderCart(listElement, items);
          }
        }
      });
    }
  }

  renderCart(listElement, items) {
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

  async handleSubmit(e) {
    e.preventDefault();

    if (!this.isLoggedIn()) {
      window.location.href = 'login.html';
      return;
    }

    const cart = this.getCart();
    if (cart.length === 0) {
      this.showMessage('El carrito está vacío', true);
      return;
    }

    const paymentMethod = this.form.querySelector('select')?.value || 'efectivo';
    
    // Preparar items para la orden
    const items = cart.map(item => ({
      product_id: parseInt(item.id),
      quantity: item.quantity || 1
    }));

    const submitBtn = this.form.querySelector('button');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Procesando...';
    submitBtn.disabled = true;

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.getToken()}`
        },
        body: JSON.stringify({
          items,
          payment_method: paymentMethod
        })
      });

      const data = await response.json();

      if (response.ok) {
        // Limpiar carrito
        localStorage.setItem('carrito', '[]');
        this.showMessage(`¡Orden #${data.order.id} creada exitosamente! Total: $${data.order.total.toLocaleString()}`);
        
        // Recargar carrito visual
        const listElement = document.querySelector('#lista-carrito tbody');
        if (listElement) {
          this.renderCart(listElement, []);
        }
      } else {
        this.showMessage(data.error || 'Error al procesar la orden', true);
      }
    } catch (error) {
      console.error('Error:', error);
      this.showMessage('Error de conexión. Intenta nuevamente.', true);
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
  window.paymentHandler = new PaymentHandler();

  // Toggle menu para móviles
  window.toggleMenu = function() {
    const nav = document.getElementById("navmenu");
    if (nav) {
      nav.classList.toggle("active");
    }
  };
});