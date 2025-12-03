/**
 * ? Módulo de Conexión a Base de Datos
 * @description Pool de conexiones MySQL para Super Tienda
 * @version 1.0.0
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

// * Configuración del pool de conexiones
const configuracionPool = {
  host: process.env.BD_HOST || 'localhost',
  port: parseInt(process.env.BD_PUERTO) || 3306,
  user: process.env.BD_USUARIO || 'root',
  password: process.env.BD_CONTRASENA || '1234',
  database: process.env.BD_NOMBRE || 'super_tienda_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4'
};

// * Crear pool de conexiones
const pool = mysql.createPool(configuracionPool);

/**
 * ? Verificar conexión a la base de datos
 * @returns {Promise<boolean>} Estado de la conexión
 */
async function verificarConexion() {
  try {
    const conexion = await pool.getConnection();
    console.log('✅ Conexión a MySQL establecida correctamente');
    conexion.release();
    return true;
  } catch (error) {
    console.error('❌ Error al conectar con MySQL:', error.message);
    return false;
  }
}

// * Exportar pool y función de verificación
module.exports = { pool, verificarConexion };