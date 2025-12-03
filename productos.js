/**
 * Productos.js - Lógica de la página de productos
 * Maneja la visualización de productos, carrito y reviews
 */

// =====================================================
// Clase para manejar los Productos
// =====================================================
class ProductManager {
  constructor() {
    this.boxContainer = document.getElementById('lista-1');
    this.loadMoreBtn = document.getElementById('load-more');
    this.currentItem = 8;
    this.cart = null;
    this.apiUrl = '/api/products';
    
    this.init();
  }

  init() {
    // Inicializar carrito
    this.initCart();

    // Botón cargar más
    if (this.loadMoreBtn) {
      this.loadMoreBtn.addEventListener('click', () => this.loadMore());
    }

    // Evento para agregar al carrito
    if (this.boxContainer) {
      this.boxContainer.addEventListener('click', (e) => this.handleAddToCart(e));
    }
  }

  initCart() {
    // Usar carrito global si existe o crear uno nuevo
    if (window.ShoppingCart) {
      this.cart = new window.ShoppingCart();
    } else {
      // Carrito simple si ShoppingCart no está disponible
      this.cart = {
        items: JSON.parse(localStorage.getItem('carrito') || '[]'),
        addItem: function(item) {
          const existingIndex = this.items.findIndex(i => i.id === item.id);
          if (existingIndex > -1) {
            this.items[existingIndex].quantity = (this.items[existingIndex].quantity || 1) + 1;
          } else {
            this.items.push({ ...item, quantity: 1 });
          }
          localStorage.setItem('carrito', JSON.stringify(this.items));
          this.render();
        },
        removeItem: function(id) {
          this.items = this.items.filter(item => item.id !== id);
          localStorage.setItem('carrito', JSON.stringify(this.items));
          this.render();
        },
        empty: function() {
          this.items = [];
          localStorage.setItem('carrito', JSON.stringify(this.items));
          this.render();
        },
        render: function() {
          const listElement = document.querySelector('#lista-carrito tbody');
          if (!listElement) return;
          
          listElement.innerHTML = '';
          
          if (this.items.length === 0) {
            listElement.innerHTML = `
              <tr><td colspan="4" style="text-align: center;">El carrito está vacío</td></tr>
            `;
            return;
          }

          this.items.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
              <td><img src="${item.imagen}" width="80" height="80" style="object-fit: cover;"></td>
              <td>${item.titulo} ${item.quantity > 1 ? `(x${item.quantity})` : ''}</td>
              <td>${item.precio}</td>
              <td><a href="#" class="borrar-elemento" data-id="${item.id}">X</a></td>
            `;
            listElement.appendChild(row);
          });

          // Total
          const total = this.items.reduce((sum, item) => {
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
      };
      this.cart.render();
    }

    // Evento vaciar carrito
    const vaciarBtn = document.getElementById('vaciar-carrito');
    if (vaciarBtn) {
      vaciarBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.cart.empty();
      });
    }

    // Evento eliminar del carrito
    const carritoElement = document.getElementById('carrito');
    if (carritoElement) {
      carritoElement.addEventListener('click', (e) => {
        if (e.target.classList.contains('borrar-elemento')) {
          e.preventDefault();
          const id = e.target.getAttribute('data-id');
          this.cart.removeItem(id);
        }
      });
    }
  }

  handleAddToCart(e) {
    e.preventDefault();
    
    if (e.target.classList.contains('agregar-carrito')) {
      const box = e.target.closest('.box');
      if (!box) return;

      const item = {
        id: e.target.getAttribute('data-id'),
        imagen: box.querySelector('img')?.src || '',
        titulo: box.querySelector('h3')?.textContent || 'Producto',
        precio: box.querySelector('.precio')?.textContent || '$0'
      };

      this.cart.addItem(item);
      
      // Feedback visual
      this.showAddedFeedback(e.target);
    }
  }

  showAddedFeedback(button) {
    const originalText = button.textContent;
    button.textContent = '✓ Agregado';
    button.style.backgroundColor = '#13462E';
    
    setTimeout(() => {
      button.textContent = originalText;
      button.style.backgroundColor = '';
    }, 1500);
  }

  loadMore() {
    const boxes = [...document.querySelectorAll('.box-container .box')];
    
    for (let i = this.currentItem; i < Math.min(this.currentItem + 4, boxes.length); i++) {
      if (boxes[i]) {
        boxes[i].style.display = 'inline-block';
      }
    }
    
    this.currentItem += 4;
    
    if (this.currentItem >= boxes.length && this.loadMoreBtn) {
      this.loadMoreBtn.style.display = 'none';
    }
  }
}

// =====================================================
// Clase para manejar las Reviews
// =====================================================
class ReviewManager {
  constructor() {
    this.apiUrl = '/api/reviews';
  }

  isLoggedIn() {
    return !!localStorage.getItem('token');
  }

  getToken() {
    return localStorage.getItem('token');
  }

  async getProductReviews(productId) {
    try {
      const response = await fetch(`${this.apiUrl}/product/${productId}`);
      return await response.json();
    } catch (error) {
      console.error('Error obteniendo reviews:', error);
      return { reviews: [], stats: null };
    }
  }

  async submitReview(productId, rating, comment) {
    if (!this.isLoggedIn()) {
      throw new Error('Debes iniciar sesión para dejar una opinión');
    }

    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getToken()}`
      },
      body: JSON.stringify({
        product_id: productId,
        rating,
        comment
      })
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Error al enviar la opinión');
    }

    return data;
  }

  renderStars(rating) {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5;
    let stars = '';
    
    for (let i = 0; i < fullStars; i++) {
      stars += '★';
    }
    if (halfStar) {
      stars += '½';
    }
    for (let i = stars.length; i < 5; i++) {
      stars += '☆';
    }
    
    return stars;
  }
}

// =====================================================
// Inicialización cuando el DOM está listo
// =====================================================
document.addEventListener('DOMContentLoaded', () => {
  // Inicializar gestor de productos
  window.productManager = new ProductManager();

  // Inicializar gestor de reviews
  window.reviewManager = new ReviewManager();

  // Función toggle menu para móviles
  window.toggleMenu = function() {
    const nav = document.getElementById("navmenu");
    if (nav) {
      nav.classList.toggle("active");
    }
  };
});