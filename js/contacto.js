/**
 * =====================================================
 * MÓDULO DE CONTACTO - Super Tienda
 * Gestión del formulario de contacto
 * =====================================================
 * @author Super Tienda Team
 * @version 1.0.0
 */

'use strict';

/**
 * ? Clase GestorContacto
 * Maneja el formulario de contacto y validaciones
 */
class GestorContacto {
    /**
     * Constructor del gestor de contacto
     */
    constructor() {
        // * Elementos del DOM
        this.formulario = document.getElementById('formulario-contacto-form');
        this.btnEnviar = this.formulario?.querySelector('button[type="submit"]');
        
        // * Estado
        this.enviando = false;
        
        this.inicializar();
    }
    
    /**
     * Inicializa el gestor de contacto
     * @returns {void}
     */
    inicializar() {
        this.configurarEventos();
        console.log('📬 Módulo de Contacto inicializado');
    }
    
    /**
     * Configura los eventos del formulario
     * @returns {void}
     */
    configurarEventos() {
        if (!this.formulario) return;
        
        // * Envío del formulario
        this.formulario.addEventListener('submit', (e) => {
            e.preventDefault();
            this.enviarMensaje();
        });
        
        // * Validación en tiempo real
        const campos = this.formulario.querySelectorAll('input, select, textarea');
        campos.forEach(campo => {
            campo.addEventListener('blur', () => this.validarCampo(campo));
            campo.addEventListener('input', () => this.limpiarError(campo));
        });
    }
    
    /**
     * Valida un campo individual
     * @param {HTMLElement} campo - Campo a validar
     * @returns {boolean} True si es válido
     */
    validarCampo(campo) {
        const esValido = campo.checkValidity();
        
        if (!esValido) {
            this.mostrarErrorCampo(campo, campo.validationMessage);
        } else {
            this.limpiarError(campo);
        }
        
        return esValido;
    }
    
    /**
     * Muestra un mensaje de error para un campo
     * @param {HTMLElement} campo - Campo con error
     * @param {string} mensaje - Mensaje de error
     * @returns {void}
     */
    mostrarErrorCampo(campo, mensaje) {
        campo.classList.add('campo--error');
        
        let errorDiv = campo.parentNode.querySelector('.campo__error');
        if (!errorDiv) {
            errorDiv = document.createElement('span');
            errorDiv.className = 'campo__error';
            campo.parentNode.appendChild(errorDiv);
        }
        errorDiv.textContent = mensaje;
    }
    
    /**
     * Limpia el error de un campo
     * @param {HTMLElement} campo - Campo a limpiar
     * @returns {void}
     */
    limpiarError(campo) {
        campo.classList.remove('campo--error');
        const errorDiv = campo.parentNode.querySelector('.campo__error');
        if (errorDiv) {
            errorDiv.remove();
        }
    }
    
    /**
     * ? Envía el mensaje de contacto (simulado)
     * @returns {Promise<void>}
     */
    async enviarMensaje() {
        if (this.enviando || !this.formulario.checkValidity()) return;
        
        this.enviando = true;
        this.btnEnviar.classList.add('boton--procesando');
        this.btnEnviar.disabled = true;
        
        try {
            // * Obtener datos del formulario
            const formData = new FormData(this.formulario);
            const datos = Object.fromEntries(formData.entries());
            
            // * Simular envío (1.5-2.5 segundos)
            await this.simularEnvio();
            
            // * Mostrar mensaje de éxito
            this.mostrarExito(datos);
            
            // * Limpiar formulario
            this.formulario.reset();
            
            // * Log para desarrollo
            console.log('✅ Mensaje enviado:', datos);
            
        } catch (error) {
            console.error('Error al enviar mensaje:', error);
            this.mostrarError('Hubo un error al enviar tu mensaje. Inténtalo de nuevo.');
        } finally {
            this.enviando = false;
            this.btnEnviar.classList.remove('boton--procesando');
            this.btnEnviar.disabled = false;
        }
    }
    
    /**
     * Simula el tiempo de envío
     * @returns {Promise<void>}
     */
    simularEnvio() {
        return new Promise(resolve => {
            const tiempo = 1500 + Math.random() * 1000;
            setTimeout(resolve, tiempo);
        });
    }
    
    /**
     * Muestra un mensaje de éxito
     * @param {Object} datos - Datos enviados
     * @returns {void}
     */
    mostrarExito(datos) {
        // * Crear notificación de éxito
        const notificacion = document.createElement('div');
        notificacion.className = 'notificacion notificacion--exito';
        notificacion.innerHTML = `
            <div class="notificacion__contenido">
                <span class="notificacion__icono">✓</span>
                <div class="notificacion__texto">
                    <strong>¡Mensaje enviado!</strong>
                    <p>Gracias ${datos.nombre}, te responderemos pronto a ${datos.correo}</p>
                </div>
                <button class="notificacion__cerrar" aria-label="Cerrar">×</button>
            </div>
        `;
        
        // * Estilos inline para la notificación
        notificacion.style.cssText = `
            position: fixed;
            top: 1.5rem;
            right: 1.5rem;
            background: #10b981;
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 0.5rem;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 1000;
            animation: slideIn 0.3s ease-out;
            max-width: 90%;
            width: 24rem;
        `;
        
        // * Agregar estilos de animación
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            .notificacion__contenido {
                display: flex;
                align-items: flex-start;
                gap: 0.75rem;
            }
            .notificacion__icono {
                font-size: 1.5rem;
                font-weight: bold;
            }
            .notificacion__texto p {
                margin: 0.25rem 0 0;
                font-size: 0.875rem;
                opacity: 0.9;
            }
            .notificacion__cerrar {
                background: none;
                border: none;
                color: white;
                font-size: 1.5rem;
                cursor: pointer;
                padding: 0;
                margin-left: auto;
                opacity: 0.8;
                transition: opacity 0.2s;
            }
            .notificacion__cerrar:hover {
                opacity: 1;
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(notificacion);
        
        // * Cerrar notificación
        const btnCerrar = notificacion.querySelector('.notificacion__cerrar');
        btnCerrar.addEventListener('click', () => notificacion.remove());
        
        // * Auto-cerrar después de 5 segundos
        setTimeout(() => {
            if (document.body.contains(notificacion)) {
                notificacion.style.animation = 'slideIn 0.3s ease-out reverse';
                setTimeout(() => notificacion.remove(), 300);
            }
        }, 5000);
    }
    
    /**
     * Muestra un mensaje de error
     * @param {string} mensaje - Mensaje de error
     * @returns {void}
     */
    mostrarError(mensaje) {
        alert(mensaje);
    }
}

// =====================================================
// ? INICIALIZACIÓN
// =====================================================

/**
 * Inicializa el módulo cuando el DOM está listo
 */
document.addEventListener('DOMContentLoaded', () => {
    window.gestorContacto = new GestorContacto();
});
