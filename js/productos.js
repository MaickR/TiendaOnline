/**
 * ? Productos.js - Lógica de la página de productos
 * @description Maneja agregar productos al carrito
 * @version 1.0.0
 */

// =====================================================
// ? CLASE: GestorProductos
// ? Maneja la interacción con los productos
// =====================================================

class GestorProductos {
  /**
   * * Constructor del gestor
   */
  constructor() {
    /** @type {HTMLElement|null} Contenedor de productos */
    this.contenedor = document.getElementById('contenedor-productos');
    
    this.inicializar();
  }

  /**
   * * Inicializa los eventos de los productos
   */
  inicializar() {
    if (!this.contenedor) return;

    // Delegación de eventos para botones de agregar
    this.contenedor.addEventListener('click', (evento) => {
      this.manejarClicAgregar(evento);
    });
  }

  /**
   * * Maneja el clic en botón agregar al carrito
   * @param {Event} evento - Evento del clic
   */
  manejarClicAgregar(evento) {
    const boton = evento.target.closest('.agregar-carrito');
    if (!boton) return;

    evento.preventDefault();

    // Obtener el artículo del producto
    const articulo = boton.closest('.producto');
    if (!articulo) return;

    // Extraer datos del producto
    const producto = {
      id: boton.getAttribute('data-id'),
      imagen: articulo.querySelector('.producto__imagen')?.src || '',
      titulo: articulo.querySelector('.producto__nombre')?.textContent || 'Producto',
      precio: articulo.querySelector('.producto__precio')?.textContent || '$0'
    };

    // Agregar al carrito global
    if (window.carritoCompras) {
      window.carritoCompras.agregarItem(producto);
    }

    // Feedback visual en el botón
    this.mostrarFeedback(boton);
  }

  /**
   * * Muestra feedback visual en el botón
   * @param {HTMLElement} boton - Botón clickeado
   */
  mostrarFeedback(boton) {
    const textoOriginal = boton.innerHTML;
    
    boton.innerHTML = '✓ Agregado';
    boton.classList.add('boton--agregado');
    boton.disabled = true;

    setTimeout(() => {
      boton.innerHTML = textoOriginal;
      boton.classList.remove('boton--agregado');
      boton.disabled = false;
    }, 1500);
  }
}

// =====================================================
// ? CLASE: GestorResenas
// ? Maneja las reseñas de productos
// =====================================================

class GestorResenas {
  /**
   * * Constructor del gestor
   */
  constructor() {
    this.urlApi = '/api/resenas';
  }

  /**
   * * Verifica si el usuario está autenticado
   * @returns {boolean} True si hay sesión activa
   */
  estaAutenticado() {
    return !!localStorage.getItem('token');
  }

  /**
   * * Obtiene las reseñas de un producto
   * @param {string} productoId - ID del producto
   * @returns {Promise<Object>} Reseñas y estadísticas
   */
  async obtenerResenas(productoId) {
    try {
      const respuesta = await fetch(`${this.urlApi}/producto/${productoId}`);
      return await respuesta.json();
    } catch (error) {
      console.error('❌ Error obteniendo reseñas:', error);
      return { datos: [], estadisticas: null };
    }
  }

  /**
   * * Envía una reseña
   * @param {string} productoId - ID del producto
   * @param {number} calificacion - Calificación 1-5
   * @param {string} comentario - Comentario de la reseña
   * @returns {Promise<Object>} Resultado
   */
  async enviarResena(productoId, calificacion, comentario) {
    if (!this.estaAutenticado()) {
      throw new Error('Debes iniciar sesión para dejar una reseña');
    }

    const respuesta = await fetch(this.urlApi, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({
        productoId,
        calificacion,
        comentario
      })
    });

    const datos = await respuesta.json();
    
    if (!respuesta.ok) {
      throw new Error(datos.mensaje || 'Error al enviar la reseña');
    }

    return datos;
  }

  /**
   * * Renderiza estrellas de calificación
   * @param {number} calificacion - Calificación 1-5
   * @returns {string} HTML de estrellas
   */
  renderizarEstrellas(calificacion) {
    const llenas = Math.floor(calificacion);
    const mitad = calificacion % 1 >= 0.5;
    let estrellas = '';
    
    for (let i = 0; i < llenas; i++) {
      estrellas += '★';
    }
    if (mitad) {
      estrellas += '½';
    }
    const vacias = 5 - Math.ceil(calificacion);
    for (let i = 0; i < vacias; i++) {
      estrellas += '☆';
    }
    
    return estrellas;
  }
}

// =====================================================
// ? INICIALIZACIÓN
// =====================================================

document.addEventListener('DOMContentLoaded', () => {
  // Inicializar gestor de productos
  window.gestorProductos = new GestorProductos();

  // Inicializar gestor de reseñas
  window.gestorResenas = new GestorResenas();

  console.log('✅ Página de productos inicializada');
});
