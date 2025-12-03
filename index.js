/**
 * Index.js - Lógica de la página principal
 * Maneja el carrito de compras y la navegación
 */

// =====================================================
// Clase para manejar la API
// =====================================================
class ApiService {
  constructor(baseUrl = '') {
    this.baseUrl = baseUrl;
  }

  getToken() {
    return localStorage.getItem('token');
  }

  getHeaders() {
    const headers = {
      'Content-Type': 'application/json'
    };
    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  async get(endpoint) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'GET',
      headers: this.getHeaders()
    });
    return response.json();
  }

  async post(endpoint, data) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(data)
    });
    return { response, data: await response.json() };
  }
}

// =====================================================
// Clase para manejar el Carrito de Compras
// =====================================================
class ShoppingCart {
  constructor() {
    this.items = this.loadFromStorage();
    this.listElement = document.querySelector('#lista-carrito tbody');
    this.emptyBtn = document.getElementById('vaciar-carrito');
    this.init();
  }

  init() {
    // Renderizar items guardados
    this.render();

    // Botón vaciar carrito
    if (this.emptyBtn) {
      this.emptyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.empty();
      });
    }

    // Escuchar eventos del carrito
    const carritoElement = document.getElementById('carrito');
    if (carritoElement) {
      carritoElement.addEventListener('click', (e) => {
        if (e.target.classList.contains('borrar-elemento')) {
          e.preventDefault();
          const id = e.target.getAttribute('data-id');
          this.removeItem(id);
        }
      });
    }
  }

  loadFromStorage() {
    const saved = localStorage.getItem('carrito');
    return saved ? JSON.parse(saved) : [];
  }

  saveToStorage() {
    localStorage.setItem('carrito', JSON.stringify(this.items));
  }

  addItem(item) {
    // Verificar si ya existe
    const existingIndex = this.items.findIndex(i => i.id === item.id);
    if (existingIndex > -1) {
      this.items[existingIndex].quantity = (this.items[existingIndex].quantity || 1) + 1;
    } else {
      this.items.push({ ...item, quantity: 1 });
    }
    this.saveToStorage();
    this.render();
  }

  removeItem(id) {
    this.items = this.items.filter(item => item.id !== id);
    this.saveToStorage();
    this.render();
  }

  empty() {
    this.items = [];
    this.saveToStorage();
    this.render();
  }

  getTotal() {
    return this.items.reduce((total, item) => {
      const price = parseFloat(item.precio.replace(/[^0-9.-]+/g, ''));
      return total + (price * (item.quantity || 1));
    }, 0);
  }

  render() {
    if (!this.listElement) return;

    this.listElement.innerHTML = '';

    if (this.items.length === 0) {
      this.listElement.innerHTML = `
        <tr>
          <td colspan="4" style="text-align: center; padding: 20px;">
            El carrito está vacío
          </td>
        </tr>
      `;
      return;
    }

    this.items.forEach(item => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>
          <img src="${item.imagen}" width="80" height="80" style="object-fit: cover; border-radius: 5px;">
        </td>
        <td>${item.titulo} ${item.quantity > 1 ? `(x${item.quantity})` : ''}</td>
        <td>${item.precio}</td>
        <td>
          <a href="#" class="borrar-elemento" data-id="${item.id}">X</a>
        </td>
      `;
      this.listElement.appendChild(row);
    });

    // Agregar fila con total
    const totalRow = document.createElement('tr');
    totalRow.innerHTML = `
      <td colspan="2"><strong>Total:</strong></td>
      <td colspan="2"><strong>$${this.getTotal().toLocaleString()}</strong></td>
    `;
    this.listElement.appendChild(totalRow);
  }
}

// =====================================================
// Clase para manejar la autenticación del usuario
// =====================================================
class AuthManager {
  constructor() {
    this.api = new ApiService('/api');
    this.updateNavigation();
  }

  isLoggedIn() {
    return !!localStorage.getItem('token');
  }

  getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
  }

  updateNavigation() {
    const navMenu = document.getElementById('navmenu');
    if (!navMenu) return;

    const loginLink = navMenu.querySelector('a[href="login.html"]')?.parentElement;
    const registerLink = navMenu.querySelector('a[href="registro.html"]')?.parentElement;

    if (this.isLoggedIn()) {
      const user = this.getUser();

      // Ocultar login y registro
      if (loginLink) loginLink.style.display = 'none';
      if (registerLink) registerLink.style.display = 'none';

      // Agregar nombre de usuario y logout
      const userItem = document.createElement('li');
      userItem.innerHTML = `<a href="#" style="color: #9BCE21;">Hola, ${user?.name || 'Usuario'}</a>`;
      
      const logoutItem = document.createElement('li');
      logoutItem.innerHTML = `<a href="#" id="logout-btn">Cerrar Sesión</a>`;
      
      navMenu.appendChild(userItem);
      navMenu.appendChild(logoutItem);

      // Evento de logout
      document.getElementById('logout-btn')?.addEventListener('click', (e) => {
        e.preventDefault();
        this.logout();
      });
    }
  }
}

// =====================================================
// Inicialización cuando el DOM está listo
// =====================================================
document.addEventListener('DOMContentLoaded', () => {
  // Inicializar carrito
  window.shoppingCart = new ShoppingCart();

  // Inicializar autenticación
  window.authManager = new AuthManager();

  // Función toggle menu para móviles
  window.toggleMenu = function() {
    const nav = document.getElementById("navmenu");
    if (nav) {
      nav.classList.toggle("active");
    }
  };
});

// Exportar para uso global
window.ShoppingCart = ShoppingCart;
window.ApiService = ApiService;
window.AuthManager = AuthManager;