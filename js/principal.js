/**
 * ? Principal.js - Lógica principal de la aplicación
 * @description Maneja el carrito, autenticación y navegación
 * @version 1.0.0
 * 
 * * Clases incluidas:
 * * - ServicioApi: Comunicación con el backend
 * * - CarritoCompras: Gestión del carrito
 * * - GestorAutenticacion: Manejo de sesiones
 * * - ModalCompra: Modal de compra exitosa
 */

// =====================================================
// ? CLASE: ServicioApi
// ? Maneja todas las peticiones HTTP al backend
// =====================================================

class ServicioApi {
  /**
   * * Constructor del servicio
   * @param {string} urlBase - URL base de la API
   */
  constructor(urlBase = '/api') {
    this.urlBase = urlBase;
  }

  /**
   * * Obtiene el token JWT almacenado
   * @returns {string|null} Token o null si no existe
   */
  obtenerToken() {
    return localStorage.getItem('token');
  }

  /**
   * * Construye los headers para las peticiones
   * @returns {Object} Headers con autenticación
   */
  obtenerHeaders() {
    const headers = {
      'Content-Type': 'application/json'
    };
    const token = this.obtenerToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  /**
   * * Realiza una petición GET
   * @param {string} endpoint - Ruta del endpoint
   * @returns {Promise<Object>} Respuesta JSON
   */
  async obtener(endpoint) {
    try {
      const respuesta = await fetch(`${this.urlBase}${endpoint}`, {
        method: 'GET',
        headers: this.obtenerHeaders()
      });
      return await respuesta.json();
    } catch (error) {
      console.error('❌ Error en GET:', error);
      throw error;
    }
  }

  /**
   * * Realiza una petición POST
   * @param {string} endpoint - Ruta del endpoint
   * @param {Object} datos - Datos a enviar
   * @returns {Promise<Object>} Respuesta con estado y datos
   */
  async enviar(endpoint, datos) {
    try {
      const respuesta = await fetch(`${this.urlBase}${endpoint}`, {
        method: 'POST',
        headers: this.obtenerHeaders(),
        body: JSON.stringify(datos)
      });
      return {
        ok: respuesta.ok,
        estado: respuesta.status,
        datos: await respuesta.json()
      };
    } catch (error) {
      console.error('❌ Error en POST:', error);
      throw error;
    }
  }

  /**
   * * Realiza una petición PUT
   * @param {string} endpoint - Ruta del endpoint
   * @param {Object} datos - Datos a actualizar
   * @returns {Promise<Object>} Respuesta con estado y datos
   */
  async actualizar(endpoint, datos) {
    try {
      const respuesta = await fetch(`${this.urlBase}${endpoint}`, {
        method: 'PUT',
        headers: this.obtenerHeaders(),
        body: JSON.stringify(datos)
      });
      return {
        ok: respuesta.ok,
        estado: respuesta.status,
        datos: await respuesta.json()
      };
    } catch (error) {
      console.error('❌ Error en PUT:', error);
      throw error;
    }
  }

  /**
   * * Realiza una petición DELETE
   * @param {string} endpoint - Ruta del endpoint
   * @returns {Promise<Object>} Respuesta con estado y datos
   */
  async eliminar(endpoint) {
    try {
      const respuesta = await fetch(`${this.urlBase}${endpoint}`, {
        method: 'DELETE',
        headers: this.obtenerHeaders()
      });
      return {
        ok: respuesta.ok,
        estado: respuesta.status,
        datos: await respuesta.json()
      };
    } catch (error) {
      console.error('❌ Error en DELETE:', error);
      throw error;
    }
  }
}

// =====================================================
// ? CLASE: CarritoCompras
// ? Gestiona el carrito de compras con localStorage
// =====================================================

class CarritoCompras {
  /**
   * * Constructor del carrito
   */
  constructor() {
    /** @type {Array} Items del carrito */
    this.items = this.cargarDesdeStorage();
    
    /** @type {HTMLElement|null} Elemento tbody del carrito */
    this.elementoLista = document.querySelector('#carrito-tabla tbody');
    
    /** @type {HTMLElement|null} Botón vaciar carrito */
    this.botonVaciar = document.getElementById('boton-vaciar');
    
    /** @type {HTMLElement|null} Botón comprar */
    this.botonComprar = document.getElementById('boton-comprar');
    
    /** @type {HTMLElement|null} Contador del carrito */
    this.elementoContador = document.getElementById('carrito-contador');
    
    this.inicializar();
  }

  /**
   * * Inicializa los eventos del carrito
   */
  inicializar() {
    // Renderizar items guardados
    this.renderizar();

    // Botón vaciar carrito
    if (this.botonVaciar) {
      this.botonVaciar.addEventListener('click', (e) => {
        e.preventDefault();
        this.vaciar();
      });
    }

    // Botón comprar
    if (this.botonComprar) {
      this.botonComprar.addEventListener('click', (e) => {
        e.preventDefault();
        this.procesarCompra();
      });
    }

    // Eventos de eliminar item
    const contenedorCarrito = document.getElementById('carrito-dropdown');
    if (contenedorCarrito) {
      contenedorCarrito.addEventListener('click', (e) => {
        if (e.target.classList.contains('carrito__eliminar')) {
          e.preventDefault();
          const id = e.target.getAttribute('data-id');
          this.eliminarItem(id);
        }
      });
    }
  }

  /**
   * * Carga el carrito desde localStorage
   * @returns {Array} Items del carrito
   */
  cargarDesdeStorage() {
    try {
      const guardado = localStorage.getItem('carrito');
      return guardado ? JSON.parse(guardado) : [];
    } catch (error) {
      console.error('❌ Error cargando carrito:', error);
      return [];
    }
  }

  /**
   * * Guarda el carrito en localStorage
   */
  guardarEnStorage() {
    localStorage.setItem('carrito', JSON.stringify(this.items));
    this.actualizarContador();
  }

  /**
   * * Agrega un item al carrito
   * @param {Object} item - Producto a agregar
   */
  agregarItem(item) {
    const indice = this.items.findIndex(i => i.id === item.id);
    
    if (indice > -1) {
      // Incrementar cantidad si ya existe
      this.items[indice].cantidad = (this.items[indice].cantidad || 1) + 1;
    } else {
      // Agregar nuevo item
      this.items.push({ ...item, cantidad: 1 });
    }
    
    this.guardarEnStorage();
    this.renderizar();
    this.mostrarNotificacion(`✓ ${item.titulo} agregado al carrito`);
  }

  /**
   * * Elimina un item del carrito
   * @param {string} id - ID del producto a eliminar
   */
  eliminarItem(id) {
    this.items = this.items.filter(item => item.id !== id);
    this.guardarEnStorage();
    this.renderizar();
  }

  /**
   * * Vacía completamente el carrito
   */
  vaciar() {
    this.items = [];
    this.guardarEnStorage();
    this.renderizar();
    this.mostrarNotificacion('Carrito vaciado');
  }

  /**
   * * Calcula el total del carrito
   * @returns {number} Total en pesos
   */
  calcularTotal() {
    return this.items.reduce((total, item) => {
      const precio = this.extraerPrecio(item.precio);
      return total + (precio * (item.cantidad || 1));
    }, 0);
  }

  /**
   * * Extrae el valor numérico de un precio formateado
   * @param {string} precioTexto - Precio como texto (ej: "$6.000")
   * @returns {number} Valor numérico
   */
  extraerPrecio(precioTexto) {
    if (typeof precioTexto === 'number') return precioTexto;
    return parseFloat(precioTexto.replace(/[^0-9.-]+/g, '')) || 0;
  }

  /**
   * * Formatea un número como precio
   * @param {number} valor - Valor numérico
   * @returns {string} Precio formateado
   */
  formatearPrecio(valor) {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(valor);
  }

  /**
   * * Obtiene la cantidad total de items
   * @returns {number} Cantidad total
   */
  obtenerCantidadTotal() {
    return this.items.reduce((total, item) => total + (item.cantidad || 1), 0);
  }

  /**
   * * Actualiza el contador visual del carrito
   */
  actualizarContador() {
    if (this.elementoContador) {
      const cantidad = this.obtenerCantidadTotal();
      this.elementoContador.textContent = cantidad;
      this.elementoContador.style.display = cantidad > 0 ? 'flex' : 'none';
    }
  }

  /**
   * * Renderiza el carrito en el DOM
   */
  renderizar() {
    if (!this.elementoLista) return;

    this.elementoLista.innerHTML = '';

    if (this.items.length === 0) {
      this.elementoLista.innerHTML = `
        <tr>
          <td colspan="4" class="carrito__vacio">
            <div class="carrito__vacio-icono">🛒</div>
            <p>El carrito está vacío</p>
          </td>
        </tr>
      `;
      this.actualizarBotones(false);
      return;
    }

    // Renderizar cada item
    this.items.forEach(item => {
      const fila = document.createElement('tr');
      fila.innerHTML = `
        <td>
          <img 
            src="${item.imagen}" 
            alt="${item.titulo}"
            class="carrito__imagen"
          >
        </td>
        <td>
          ${item.titulo}
          ${item.cantidad > 1 ? `<span class="texto-secundario"> (x${item.cantidad})</span>` : ''}
        </td>
        <td>${item.precio}</td>
        <td>
          <span class="carrito__eliminar" data-id="${item.id}" title="Eliminar">×</span>
        </td>
      `;
      this.elementoLista.appendChild(fila);
    });

    // Agregar fila de total
    const filaTotal = document.createElement('tr');
    filaTotal.className = 'carrito__fila-total';
    filaTotal.innerHTML = `
      <td colspan="2"><strong>Total:</strong></td>
      <td colspan="2"><strong class="texto-primario">${this.formatearPrecio(this.calcularTotal())}</strong></td>
    `;
    this.elementoLista.appendChild(filaTotal);

    this.actualizarBotones(true);
    this.actualizarContador();
  }

  /**
   * * Actualiza el estado de los botones del carrito
   * @param {boolean} habilitado - Si los botones deben estar habilitados
   */
  actualizarBotones(habilitado) {
    if (this.botonComprar) {
      this.botonComprar.disabled = !habilitado;
      this.botonComprar.style.opacity = habilitado ? '1' : '0.5';
    }
    if (this.botonVaciar) {
      this.botonVaciar.disabled = !habilitado;
      this.botonVaciar.style.opacity = habilitado ? '1' : '0.5';
    }
  }

  /**
   * * Muestra una notificación temporal
   * @param {string} mensaje - Mensaje a mostrar
   */
  mostrarNotificacion(mensaje) {
    // Remover notificación anterior si existe
    const anterior = document.querySelector('.notificacion-carrito');
    if (anterior) anterior.remove();

    const notificacion = document.createElement('div');
    notificacion.className = 'notificacion-carrito';
    notificacion.textContent = mensaje;
    notificacion.style.cssText = `
      position: fixed;
      bottom: 1.25rem;
      right: 1.25rem;
      background-color: var(--color-secundario, #13462E);
      color: white;
      padding: 0.75rem 1.5rem;
      border-radius: 0.5rem;
      font-size: 0.875rem;
      font-weight: 500;
      z-index: 9999;
      animation: aparecer 0.3s ease-out;
      box-shadow: 0 0.25rem 0.75rem rgba(0, 0, 0, 0.2);
    `;
    
    document.body.appendChild(notificacion);
    
    setTimeout(() => {
      notificacion.style.opacity = '0';
      notificacion.style.transition = 'opacity 0.3s ease';
      setTimeout(() => notificacion.remove(), 300);
    }, 2500);
  }

  /**
   * * Procesa la compra (simulada o real)
   */
  async procesarCompra() {
    const gestorAuth = window.gestorAutenticacion;
    
    // Verificar autenticación
    if (!gestorAuth || !gestorAuth.estaAutenticado()) {
      this.mostrarNotificacion('⚠️ Inicia sesión para comprar');
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 1500);
      return;
    }

    // Verificar carrito no vacío
    if (this.items.length === 0) {
      this.mostrarNotificacion('⚠️ El carrito está vacío');
      return;
    }

    // Mostrar modal de compra exitosa (simulada)
    this.simularCompraExitosa();
  }

  /**
   * * Simula una compra exitosa
   */
  simularCompraExitosa() {
    const total = this.calcularTotal();
    const cantidad = this.obtenerCantidadTotal();
    const numeroOrden = `ORD-${Date.now().toString().slice(-8)}`;
    
    // Crear y mostrar modal
    const modal = new ModalCompra({
      numeroOrden,
      total: this.formatearPrecio(total),
      cantidadItems: cantidad,
      metodoPago: 'Tarjeta de crédito (Simulado)',
      fechaEntrega: this.calcularFechaEntrega()
    });
    
    modal.mostrar();
    
    // Vaciar carrito después de mostrar el modal
    this.items = [];
    this.guardarEnStorage();
    this.renderizar();
  }

  /**
   * * Calcula la fecha estimada de entrega
   * @returns {string} Fecha formateada
   */
  calcularFechaEntrega() {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + 3); // 3 días hábiles
    return fecha.toLocaleDateString('es-CO', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
}

// =====================================================
// ? CLASE: ModalCompra
// ? Muestra el modal de confirmación de compra
// =====================================================

class ModalCompra {
  /**
   * * Constructor del modal
   * @param {Object} datos - Datos de la compra
   */
  constructor(datos) {
    this.datos = datos;
    this.elemento = null;
  }

  /**
   * * Crea el HTML del modal
   * @returns {string} HTML del modal
   */
  crearHTML() {
    return `
      <div class="modal modal--activo" id="modal-compra">
        <div class="modal__contenido">
          <button class="modal__cerrar" id="modal-cerrar">&times;</button>
          
          <div class="modal__icono">
            <span class="modal__icono--exito">✓</span>
          </div>
          
          <h2 class="modal__titulo">¡Compra Exitosa!</h2>
          
          <p class="modal__mensaje">
            Tu pedido ha sido procesado correctamente. 
            Recibirás un correo de confirmación con los detalles.
          </p>
          
          <div class="modal__detalles">
            <div class="modal__detalle">
              <span class="modal__detalle-etiqueta">Número de orden:</span>
              <span class="modal__detalle-valor">${this.datos.numeroOrden}</span>
            </div>
            <div class="modal__detalle">
              <span class="modal__detalle-etiqueta">Productos:</span>
              <span class="modal__detalle-valor">${this.datos.cantidadItems} items</span>
            </div>
            <div class="modal__detalle">
              <span class="modal__detalle-etiqueta">Método de pago:</span>
              <span class="modal__detalle-valor">${this.datos.metodoPago}</span>
            </div>
            <div class="modal__detalle">
              <span class="modal__detalle-etiqueta">Entrega estimada:</span>
              <span class="modal__detalle-valor">${this.datos.fechaEntrega}</span>
            </div>
            <div class="modal__detalle">
              <span class="modal__detalle-etiqueta">Total pagado:</span>
              <span class="modal__detalle-valor texto-primario">${this.datos.total}</span>
            </div>
          </div>
          
          <button class="boton boton--primario boton--bloque" id="modal-continuar">
            Continuar Comprando
          </button>
        </div>
      </div>
    `;
  }

  /**
   * * Muestra el modal
   */
  mostrar() {
    // Insertar modal en el DOM
    document.body.insertAdjacentHTML('beforeend', this.crearHTML());
    this.elemento = document.getElementById('modal-compra');
    
    // Bloquear scroll del body
    document.body.style.overflow = 'hidden';
    
    // Eventos para cerrar
    document.getElementById('modal-cerrar').addEventListener('click', () => this.cerrar());
    document.getElementById('modal-continuar').addEventListener('click', () => this.cerrar());
    
    // Cerrar al hacer clic fuera
    this.elemento.addEventListener('click', (e) => {
      if (e.target === this.elemento) this.cerrar();
    });
    
    // Cerrar con ESC
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.cerrar();
    });
  }

  /**
   * * Cierra el modal
   */
  cerrar() {
    if (this.elemento) {
      this.elemento.style.opacity = '0';
      this.elemento.style.transition = 'opacity 0.3s ease';
      
      setTimeout(() => {
        this.elemento.remove();
        document.body.style.overflow = '';
      }, 300);
    }
  }
}

// =====================================================
// ? CLASE: GestorAutenticacion
// ? Maneja la sesión del usuario
// =====================================================

class GestorAutenticacion {
  /**
   * * Constructor del gestor
   */
  constructor() {
    this.api = new ServicioApi('/api');
    this.actualizarNavegacion();
  }

  /**
   * * Verifica si el usuario está autenticado
   * @returns {boolean} True si hay sesión activa
   */
  estaAutenticado() {
    return !!localStorage.getItem('token');
  }

  /**
   * * Obtiene los datos del usuario actual
   * @returns {Object|null} Datos del usuario o null
   */
  obtenerUsuario() {
    try {
      const usuario = localStorage.getItem('usuario');
      return usuario ? JSON.parse(usuario) : null;
    } catch {
      return null;
    }
  }

  /**
   * * Cierra la sesión del usuario
   */
  cerrarSesion() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    window.location.href = 'index.html';
  }

  /**
   * * Actualiza la navegación según el estado de autenticación
   */
  actualizarNavegacion() {
    const menuNav = document.getElementById('menu-navegacion');
    if (!menuNav) return;

    const enlaceLogin = menuNav.querySelector('a[href="login.html"]')?.parentElement;
    const enlaceRegistro = menuNav.querySelector('a[href="registro.html"]')?.parentElement;

    if (this.estaAutenticado()) {
      const usuario = this.obtenerUsuario();
      
      // Ocultar login y registro
      if (enlaceLogin) enlaceLogin.style.display = 'none';
      if (enlaceRegistro) enlaceRegistro.style.display = 'none';

      // Agregar nombre de usuario
      const itemUsuario = document.createElement('li');
      itemUsuario.innerHTML = `
        <a href="#" class="navegacion__enlace texto-primario">
          👤 ${usuario?.nombre || 'Usuario'}
        </a>
      `;
      
      // Agregar botón logout
      const itemLogout = document.createElement('li');
      itemLogout.innerHTML = `
        <a href="#" class="navegacion__enlace" id="boton-logout">
          Cerrar Sesión
        </a>
      `;
      
      menuNav.appendChild(itemUsuario);
      menuNav.appendChild(itemLogout);

      // Evento de logout
      document.getElementById('boton-logout')?.addEventListener('click', (e) => {
        e.preventDefault();
        this.cerrarSesion();
      });
    }
  }
}

// =====================================================
// ? INICIALIZACIÓN GLOBAL
// =====================================================

document.addEventListener('DOMContentLoaded', () => {
  // * Inicializar carrito de compras
  window.carritoCompras = new CarritoCompras();

  // * Inicializar gestor de autenticación
  window.gestorAutenticacion = new GestorAutenticacion();

  // * Inicializar servicio API
  window.servicioApi = new ServicioApi('/api');

  // * Toggle menu móvil
  window.alternarMenu = function() {
    const nav = document.getElementById('menu-navegacion');
    if (nav) {
      nav.classList.toggle('activo');
    }
  };

  console.log('✅ Super Tienda inicializada correctamente');
});

// =====================================================
// ? EXPORTAR PARA USO GLOBAL
// =====================================================

window.ServicioApi = ServicioApi;
window.CarritoCompras = CarritoCompras;
window.ModalCompra = ModalCompra;
window.GestorAutenticacion = GestorAutenticacion;
