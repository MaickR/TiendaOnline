/**
 * ? Middleware de Autenticación JWT
 * @description Verificación de tokens y control de acceso
 * @version 1.0.0
 */

const jwt = require('jsonwebtoken');

/**
 * ? Verificar token JWT
 * @description Middleware que valida el token de autenticación
 * @param {Request} peticion - Objeto de petición Express
 * @param {Response} respuesta - Objeto de respuesta Express
 * @param {Function} siguiente - Función next de Express
 */
function verificarToken(peticion, respuesta, siguiente) {
  try {
    // * Obtener token del header Authorization
    const cabecera = peticion.headers.authorization;
    
    if (!cabecera || !cabecera.startsWith('Bearer ')) {
      return respuesta.status(401).json({
        exito: false,
        mensaje: 'Token de acceso no proporcionado'
      });
    }

    const token = cabecera.split(' ')[1];

    // * Verificar y decodificar token
    const datosDecodificados = jwt.verify(token, process.env.JWT_SECRETO);
    
    // * Agregar datos del usuario a la petición
    peticion.usuario = datosDecodificados;
    
    siguiente();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return respuesta.status(401).json({
        exito: false,
        mensaje: 'Token expirado. Por favor, inicia sesión nuevamente.'
      });
    }
    
    return respuesta.status(401).json({
      exito: false,
      mensaje: 'Token inválido'
    });
  }
}

/**
 * ? Verificar rol de administrador
 * @description Middleware que verifica si el usuario es administrador
 * @param {Request} peticion - Objeto de petición Express
 * @param {Response} respuesta - Objeto de respuesta Express
 * @param {Function} siguiente - Función next de Express
 */
function verificarAdmin(peticion, respuesta, siguiente) {
  if (peticion.usuario.rol !== 'administrador') {
    return respuesta.status(403).json({
      exito: false,
      mensaje: 'Acceso denegado. Se requieren permisos de administrador.'
    });
  }
  siguiente();
}

/**
 * ? Token opcional
 * @description Middleware que verifica el token si existe, pero no lo requiere
 * @param {Request} peticion - Objeto de petición Express
 * @param {Response} respuesta - Objeto de respuesta Express
 * @param {Function} siguiente - Función next de Express
 */
function tokenOpcional(peticion, respuesta, siguiente) {
  try {
    const cabecera = peticion.headers.authorization;
    
    if (cabecera && cabecera.startsWith('Bearer ')) {
      const token = cabecera.split(' ')[1];
      const datosDecodificados = jwt.verify(token, process.env.JWT_SECRETO);
      peticion.usuario = datosDecodificados;
    }
  } catch (error) {
    // * Token inválido, continuar sin autenticación
    peticion.usuario = null;
  }
  
  siguiente();
}

module.exports = {
  verificarToken,
  verificarAdmin,
  tokenOpcional
};
