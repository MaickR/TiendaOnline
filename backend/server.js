/**
 * ? Servidor Principal - API REST Super Tienda
 * @description Servidor Express con API REST completa
 * @version 1.0.0
 * 
 * * Módulos incluidos:
 * * - Autenticación y autorización JWT
 * * - Gestión de productos y categorías
 * * - Sistema de reseñas con calificaciones
 * * - Gestión de órdenes de compra
 * * - Administración de usuarios
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');

// ? Importar módulo de base de datos
const { pool, verificarConexion } = require('./db');

// ? Importar rutas de la API
const rutasAutenticacion = require('./routes/autenticacion');
const rutasProductos = require('./routes/productos');
const rutasResenas = require('./routes/resenas');
const rutasOrdenes = require('./routes/ordenes');
const rutasUsuarios = require('./routes/usuarios');

// * Crear aplicación Express
const aplicacion = express();

// =====================================================
// ? CONFIGURACIÓN DE SEGURIDAD Y MIDDLEWARE
// =====================================================

// * Configuración de CORS con mínima exposición
const configuracionCors = {
  origin: (origen, callback) => {
    // * Permitir orígenes configurados o sin origen (peticiones locales)
    const origenesPermitidos = (process.env.CORS_ORIGENES || 'http://localhost:3000').split(',');
    if (!origen || origenesPermitidos.includes(origen)) {
      callback(null, true);
    } else {
      callback(new Error('No permitido por CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400 // * Cache de preflight por 24 horas
};

aplicacion.use(cors(configuracionCors));

// * Seguridad HTTP con Helmet (desactivar para desarrollo local)
if (process.env.NODE_ENV === 'production') {
  aplicacion.use(helmet());
}

// * Parseo de JSON y formularios
aplicacion.use(express.json({ limit: '10mb' }));
aplicacion.use(express.urlencoded({ extended: true, limit: '10mb' }));

// * Middleware de registro de solicitudes (desarrollo)
aplicacion.use((peticion, respuesta, siguiente) => {
  const marca = new Date().toISOString();
  console.log(`[${marca}] ${peticion.method} ${peticion.path}`);
  siguiente();
});

// =====================================================
// ? RUTAS DE LA API REST
// =====================================================

// * Autenticación: registro, login, perfil
aplicacion.use('/api/autenticacion', rutasAutenticacion);

// * Productos: CRUD completo con filtros y paginación
aplicacion.use('/api/productos', rutasProductos);

// * Reseñas: opiniones con calificaciones 1-5 estrellas
aplicacion.use('/api/resenas', rutasResenas);

// * Órdenes: gestión de pedidos y compras
aplicacion.use('/api/ordenes', rutasOrdenes);

// * Usuarios: gestión administrativa
aplicacion.use('/api/usuarios', rutasUsuarios);

// =====================================================
// ? SERVIR ARCHIVOS ESTÁTICOS (FRONTEND)
// =====================================================

// * Servir frontend desde la raíz del proyecto
aplicacion.use(express.static(path.join(__dirname, '..')));

// * Ruta para imágenes
aplicacion.use('/imagenes', express.static(path.join(__dirname, '..', 'imagenes')));

// * Ruta por defecto - SPA fallback
aplicacion.get('*', (peticion, respuesta) => {
  if (!peticion.path.startsWith('/api')) {
    respuesta.sendFile(path.join(__dirname, '..', 'index.html'));
  } else {
    respuesta.status(404).json({ 
      exito: false,
      mensaje: 'Ruta de API no encontrada' 
    });
  }
});

// =====================================================
// ? MANEJO GLOBAL DE ERRORES
// =====================================================

// * Middleware de manejo de errores
aplicacion.use((error, peticion, respuesta, siguiente) => {
  console.error('❌ Error:', error.message);
  
  // * Error de CORS
  if (error.message === 'No permitido por CORS') {
    return respuesta.status(403).json({
      exito: false,
      mensaje: 'Origen no permitido'
    });
  }
  
  // * Error genérico
  respuesta.status(error.estado || 500).json({
    exito: false,
    mensaje: error.mensaje || 'Error interno del servidor',
    detalles: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

// =====================================================
// ? INICIAR SERVIDOR
// =====================================================

const PUERTO = process.env.PUERTO || 3000;

/**
 * ? Función principal de inicio del servidor
 */
async function iniciarServidor() {
  try {
    // * Verificar conexión a la base de datos
    await verificarConexion();
    
    // * Iniciar servidor HTTP
    aplicacion.listen(PUERTO, () => {
      console.log('');
      console.log('═'.repeat(55));
      console.log('  🛒 SUPER TIENDA - Servidor API REST');
      console.log('═'.repeat(55));
      console.log(`  ✅ Servidor corriendo en: http://localhost:${PUERTO}`);
      console.log('─'.repeat(55));
      console.log('  📚 Endpoints disponibles:');
      console.log('');
      console.log('  🔐 AUTENTICACIÓN:');
      console.log('     POST /api/autenticacion/registro    - Registrar usuario');
      console.log('     POST /api/autenticacion/login       - Iniciar sesión');
      console.log('     GET  /api/autenticacion/perfil      - Obtener perfil');
      console.log('');
      console.log('  📦 PRODUCTOS:');
      console.log('     GET  /api/productos                 - Listar productos');
      console.log('     GET  /api/productos/:id             - Detalle producto');
      console.log('     POST /api/productos                 - Crear producto');
      console.log('');
      console.log('  ⭐ RESEÑAS:');
      console.log('     GET  /api/resenas/producto/:id      - Reseñas de producto');
      console.log('     POST /api/resenas                   - Crear reseña');
      console.log('');
      console.log('  🛍️  ÓRDENES:');
      console.log('     GET  /api/ordenes                   - Mis órdenes');
      console.log('     POST /api/ordenes                   - Crear orden');
      console.log('═'.repeat(55));
      console.log('');
    });
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error.message);
    process.exit(1);
  }
}

// * Ejecutar servidor
iniciarServidor();