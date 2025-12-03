/**
 * =====================================================
 * MÓDULO DE PAGOS - Super Tienda
 * Gestión de checkout y simulación de compra
 * =====================================================
 * @author Super Tienda Team
 * @version 1.0.0
 */

'use strict';

/**
 * ? Clase GestorPagos
 * Maneja todo el proceso de checkout y pago
 */
class GestorPagos {
    /**
     * Constructor del gestor de pagos
     */
    constructor() {
        // * Elementos del DOM
        this.formulario = document.getElementById('formulario-pago');
        this.selectMetodo = document.getElementById('metodo-pago');
        this.camposTarjeta = document.getElementById('campos-tarjeta');
        this.btnConfirmar = document.getElementById('btn-confirmar-pago');
        this.resumenProductos = document.getElementById('resumen-productos');
        this.totalPagar = document.getElementById('total-pagar');
        this.metodoItems = document.querySelectorAll('.metodo-item');
        
        // * Modal de éxito
        this.modal = document.getElementById('modal-exito');
        this.numeroOrden = document.getElementById('numero-orden');
        this.totalPagado = document.getElementById('total-pagado');
        this.metodoUsado = document.getElementById('metodo-usado');
        this.btnCerrarModal = document.getElementById('btn-cerrar-modal');
        
        // * Estado
        this.carrito = [];
        this.totalCarrito = 0;
        
        this.inicializar();
    }
    
    /**
     * Inicializa el gestor de pagos
     * @returns {void}
     */
    inicializar() {
        this.cargarCarrito();
        this.renderizarResumen();
        this.configurarEventos();
        this.validarFormulario();
    }
    
    /**
     * Carga el carrito desde localStorage
     * @returns {void}
     */
    cargarCarrito() {
        try {
            const carritoGuardado = localStorage.getItem('carrito');
            this.carrito = carritoGuardado ? JSON.parse(carritoGuardado) : [];
            this.calcularTotal();
        } catch (error) {
            console.error('Error al cargar carrito:', error);
            this.carrito = [];
        }
    }
    
    /**
     * Calcula el total del carrito
     * @returns {void}
     */
    calcularTotal() {
        this.totalCarrito = this.carrito.reduce((suma, producto) => {
            const precio = typeof producto.precio === 'number' 
                ? producto.precio 
                : parseFloat(producto.precio.replace(/[^0-9.-]+/g, ''));
            const cantidad = producto.cantidad || 1;
            return suma + (isNaN(precio) ? 0 : precio * cantidad);
        }, 0);
    }
    
    /**
     * Renderiza el resumen de productos en el checkout
     * @returns {void}
     */
    renderizarResumen() {
        if (!this.resumenProductos) return;
        
        if (this.carrito.length === 0) {
            this.resumenProductos.innerHTML = `
                <p class="resumen-vacio">Tu carrito está vacío</p>
            `;
            if (this.btnConfirmar) this.btnConfirmar.disabled = true;
            return;
        }
        
        let html = '';
        
        this.carrito.forEach(producto => {
            const cantidad = producto.cantidad || 1;
            html += `
                <div class="resumen-item">
                    <span class="resumen-item__nombre">${producto.titulo || producto.nombre}${cantidad > 1 ? ` (x${cantidad})` : ''}</span>
                    <span class="resumen-item__precio">${producto.precio}</span>
                </div>
            `;
        });
        
        this.resumenProductos.innerHTML = html;
        if (this.totalPagar) this.totalPagar.textContent = this.formatearPrecio(this.totalCarrito);
    }
    
    /**
     * Formatea un número como precio en pesos colombianos
     * @param {number} valor - Valor a formatear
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
     * Configura todos los eventos del módulo
     * @returns {void}
     */
    configurarEventos() {
        // * Cambio de método de pago
        if (this.selectMetodo) {
            this.selectMetodo.addEventListener('change', (e) => {
                this.manejarCambioMetodo(e.target.value);
            });
        }
        
        // * Click en métodos de pago visuales
        this.metodoItems.forEach(item => {
            item.addEventListener('click', () => {
                const metodo = item.dataset.metodo;
                this.selectMetodo.value = metodo;
                this.manejarCambioMetodo(metodo);
                this.actualizarMetodosVisuales(item);
            });
        });
        
        // * Envío del formulario
        if (this.formulario) {
            this.formulario.addEventListener('submit', (e) => {
                e.preventDefault();
                this.procesarPago();
            });
        }
        
        // * Validación en tiempo real
        const campos = this.formulario?.querySelectorAll('input, select');
        campos?.forEach(campo => {
            campo.addEventListener('input', () => this.validarFormulario());
            campo.addEventListener('change', () => this.validarFormulario());
        });
        
        // * Cerrar modal
        if (this.btnCerrarModal) {
            this.btnCerrarModal.addEventListener('click', () => {
                this.cerrarModal();
            });
        }
        
        // * Cerrar modal con click fuera
        if (this.modal) {
            this.modal.addEventListener('click', (e) => {
                if (e.target === this.modal) {
                    this.cerrarModal();
                }
            });
        }
        
        // * Formateo automático de número de tarjeta
        const numeroTarjeta = document.getElementById('numero-tarjeta');
        if (numeroTarjeta) {
            numeroTarjeta.addEventListener('input', (e) => {
                this.formatearNumeroTarjeta(e.target);
            });
        }
        
        // * Formateo de fecha de expiración
        const fechaExp = document.getElementById('fecha-expiracion');
        if (fechaExp) {
            fechaExp.addEventListener('input', (e) => {
                this.formatearFechaExpiracion(e.target);
            });
        }
    }
    
    /**
     * Maneja el cambio de método de pago
     * @param {string} metodo - Método seleccionado
     * @returns {void}
     */
    manejarCambioMetodo(metodo) {
        const esTarjeta = metodo === 'credito' || metodo === 'debito';
        
        if (this.camposTarjeta) {
            this.camposTarjeta.style.display = esTarjeta ? 'block' : 'none';
            
            // * Hacer campos requeridos solo si es tarjeta
            const camposTarjetaInputs = this.camposTarjeta.querySelectorAll('input');
            camposTarjetaInputs.forEach(input => {
                input.required = esTarjeta;
            });
        }
        
        this.validarFormulario();
    }
    
    /**
     * Actualiza la visualización de métodos de pago
     * @param {HTMLElement} itemSeleccionado - Elemento seleccionado
     * @returns {void}
     */
    actualizarMetodosVisuales(itemSeleccionado) {
        this.metodoItems.forEach(item => {
            item.classList.remove('metodo-item--seleccionado');
        });
        itemSeleccionado.classList.add('metodo-item--seleccionado');
    }
    
    /**
     * Valida el formulario y habilita/deshabilita el botón
     * @returns {boolean} True si el formulario es válido
     */
    validarFormulario() {
        if (!this.formulario || !this.btnConfirmar) return false;
        
        const esValido = this.formulario.checkValidity() && this.carrito.length > 0;
        this.btnConfirmar.disabled = !esValido;
        
        return esValido;
    }
    
    /**
     * Formatea el número de tarjeta con espacios
     * @param {HTMLInputElement} input - Campo de entrada
     * @returns {void}
     */
    formatearNumeroTarjeta(input) {
        let valor = input.value.replace(/\D/g, '');
        valor = valor.replace(/(.{4})/g, '$1 ').trim();
        input.value = valor.substring(0, 19);
    }
    
    /**
     * Formatea la fecha de expiración
     * @param {HTMLInputElement} input - Campo de entrada
     * @returns {void}
     */
    formatearFechaExpiracion(input) {
        let valor = input.value.replace(/\D/g, '');
        if (valor.length >= 2) {
            valor = valor.substring(0, 2) + '/' + valor.substring(2, 4);
        }
        input.value = valor;
    }
    
    /**
     * ? Procesa el pago - Envía la orden al backend
     * @returns {Promise<void>}
     */
    async procesarPago() {
        if (!this.validarFormulario()) return;
        
        // * Verificar autenticación
        const token = localStorage.getItem('token');
        if (!token) {
            this.mostrarError('Debes iniciar sesión para realizar una compra');
            setTimeout(() => window.location.href = 'login.html', 2000);
            return;
        }
        
        // * Mostrar estado de procesamiento
        this.btnConfirmar.classList.add('boton--procesando');
        this.btnConfirmar.disabled = true;
        
        try {
            const formData = new FormData(this.formulario);
            
            // * Preparar items para el backend
            const items = this.carrito.map(item => ({
                productoId: parseInt(item.id) || 1,
                cantidad: item.cantidad || 1,
                precioUnitario: typeof item.precio === 'number' 
                    ? item.precio 
                    : parseFloat(item.precio.replace(/[^0-9.-]+/g, ''))
            }));
            
            // * Enviar orden al backend
            const respuesta = await fetch('/api/ordenes', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    items: items,
                    metodoPago: formData.get('metodo'),
                    direccionEnvio: formData.get('direccion'),
                    notas: `Tel: ${formData.get('telefono') || 'N/A'}`
                })
            });
            
            const resultado = await respuesta.json();
            
            if (respuesta.ok && resultado.exito) {
                // * Generar datos de la orden para el modal
                const datosOrden = {
                    numeroOrden: `ORD-${resultado.datos.ordenId}`,
                    fecha: new Date().toLocaleString('es-CO'),
                    total: this.formatearPrecio(resultado.datos.total || this.totalCarrito),
                    metodo: this.obtenerNombreMetodo(formData.get('metodo')),
                    cliente: {
                        nombre: formData.get('nombre'),
                        correo: formData.get('correo'),
                        telefono: formData.get('telefono'),
                        direccion: formData.get('direccion')
                    },
                    productos: [...this.carrito]
                };
                
                // * Mostrar modal de éxito
                this.mostrarExito(datosOrden);
                
                // * Limpiar carrito
                this.limpiarCarrito();
                
                // * Resetear formulario
                this.formulario.reset();
                if (this.camposTarjeta) this.camposTarjeta.style.display = 'none';
            } else {
                throw new Error(resultado.mensaje || 'Error al procesar la orden');
            }
            
        } catch (error) {
            console.error('Error al procesar pago:', error);
            this.mostrarError(error.message || 'Hubo un error al procesar tu pago. Inténtalo de nuevo.');
        } finally {
            this.btnConfirmar.classList.remove('boton--procesando');
            this.validarFormulario();
        }
    }
    
    /**
     * Obtiene el nombre legible del método de pago
     * @param {string} metodo - Código del método
     * @returns {string} Nombre legible
     */
    obtenerNombreMetodo(metodo) {
        const metodoNombres = {
            'credito': 'Tarjeta de Crédito',
            'debito': 'Tarjeta Débito',
            'nequi': 'Nequi',
            'daviplata': 'Daviplata',
            'efectivo': 'Pago en Efectivo'
        };
        return metodoNombres[metodo] || metodo;
    }
    
    /**
     * Muestra el modal de compra exitosa
     * @param {Object} datosOrden - Datos de la orden
     * @returns {void}
     */
    mostrarExito(datosOrden) {
        if (!this.modal) return;
        
        // * Actualizar contenido del modal
        if (this.numeroOrden) {
            this.numeroOrden.textContent = datosOrden.numeroOrden;
        }
        if (this.totalPagado) {
            this.totalPagado.textContent = datosOrden.total;
        }
        if (this.metodoUsado) {
            this.metodoUsado.textContent = datosOrden.metodo;
        }
        
        // * Mostrar modal
        this.modal.style.display = 'flex';
        
        // * Guardar orden en historial (localStorage)
        this.guardarOrdenEnHistorial(datosOrden);
        
        // * Log de confirmación
        console.log('✅ Compra procesada exitosamente:', datosOrden);
    }
    
    /**
     * Guarda la orden en el historial de compras
     * @param {Object} datosOrden - Datos de la orden
     * @returns {void}
     */
    guardarOrdenEnHistorial(datosOrden) {
        try {
            const historial = JSON.parse(localStorage.getItem('historialOrdenes') || '[]');
            historial.push(datosOrden);
            localStorage.setItem('historialOrdenes', JSON.stringify(historial));
        } catch (error) {
            console.error('Error al guardar en historial:', error);
        }
    }
    
    /**
     * Cierra el modal de éxito
     * @returns {void}
     */
    cerrarModal() {
        if (this.modal) {
            this.modal.style.display = 'none';
        }
    }
    
    /**
     * Muestra un mensaje de error
     * @param {string} mensaje - Mensaje a mostrar
     * @returns {void}
     */
    mostrarError(mensaje) {
        // TODO: Implementar modal de error o notificación
        alert(mensaje);
    }
    
    /**
     * Limpia el carrito después de una compra exitosa
     * @returns {void}
     */
    limpiarCarrito() {
        this.carrito = [];
        this.totalCarrito = 0;
        localStorage.removeItem('carrito');
        
        // * Actualizar contador del carrito en el header
        const contador = document.getElementById('carrito-contador');
        if (contador) {
            contador.textContent = '0';
            contador.style.display = 'none';
        }
        
        // * Actualizar resumen
        this.renderizarResumen();
    }
}

// =====================================================
// ? INICIALIZACIÓN
// =====================================================

/**
 * Inicializa el módulo cuando el DOM está listo
 */
document.addEventListener('DOMContentLoaded', () => {
    // * Crear instancia del gestor de pagos
    window.gestorPagos = new GestorPagos();
    
    console.log('📦 Módulo de Pagos inicializado');
});
