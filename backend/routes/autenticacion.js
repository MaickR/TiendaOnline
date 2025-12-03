/**
 * ? Módulo de Autenticación - API REST
 * @description Rutas para registro, login y gestión de sesiones
 * @version 1.0.0
 * 
 * * Endpoints:
 * * POST /registro     - Registrar nuevo usuario
 * * POST /login        - Iniciar sesión
 * * GET  /perfil       - Obtener perfil del usuario autenticado
 * * PUT  /perfil       - Actualizar perfil
 * * PUT  /contrasena   - Cambiar contraseña
 */

const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { verificarToken } = require('../middleware/autenticacion');
const ServicioCorreo = require('../services/correo');

const enrutador = express.Router();

// =====================================================
// ? CLASE: ControladorAutenticacion
// ? Maneja la lógica de autenticación de usuarios
// =====================================================

class ControladorAutenticacion {
  /**
   * ? Registrar nuevo usuario
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async registrar(peticion, respuesta) {
    try {
      const { nombre, correo, contrasena, telefono, direccion } = peticion.body;

      // * Validar campos requeridos
      if (!nombre || !correo || !contrasena) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'Nombre, correo y contraseña son obligatorios'
        });
      }

      // * Validar formato de correo
      const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!regexCorreo.test(correo)) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'Formato de correo electrónico inválido'
        });
      }

      // * Validar longitud de contraseña
      if (contrasena.length < 6) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'La contraseña debe tener al menos 6 caracteres'
        });
      }

      // * Verificar si el correo ya existe
      const [usuarioExistente] = await pool.query(
        'SELECT id FROM usuarios WHERE correo = ?',
        [correo.toLowerCase()]
      );

      if (usuarioExistente.length > 0) {
        return respuesta.status(409).json({
          exito: false,
          mensaje: 'El correo electrónico ya está registrado'
        });
      }

      // * Encriptar contraseña
      const contrasenaHash = await bcrypt.hash(contrasena, 10);

      // * Insertar usuario en la base de datos
      const [resultado] = await pool.query(
        `INSERT INTO usuarios (nombre, correo, contrasena_hash, telefono, direccion) 
         VALUES (?, ?, ?, ?, ?)`,
        [nombre.trim(), correo.toLowerCase(), contrasenaHash, telefono || null, direccion || null]
      );

      // * Generar token JWT
      const token = jwt.sign(
        { id: resultado.insertId, correo: correo.toLowerCase(), rol: 'cliente' },
        process.env.JWT_SECRETO,
        { expiresIn: process.env.JWT_EXPIRACION || '24h' }
      );

      // * Enviar correo de bienvenida (asíncrono, no bloquea la respuesta)
      ServicioCorreo.enviarBienvenida(nombre.trim(), correo.toLowerCase())
        .catch(err => console.error('❌ Error enviando correo:', err.message));

      respuesta.status(201).json({
        exito: true,
        mensaje: 'Usuario registrado exitosamente',
        datos: {
          id: resultado.insertId,
          nombre: nombre.trim(),
          correo: correo.toLowerCase(),
          rol: 'cliente'
        },
        token
      });

    } catch (error) {
      console.error('❌ Error en registro:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al registrar usuario'
      });
    }
  }

  /**
   * ? Iniciar sesión
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async login(peticion, respuesta) {
    try {
      const { correo, contrasena } = peticion.body;

      // * Validar campos requeridos
      if (!correo || !contrasena) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'Correo y contraseña son obligatorios'
        });
      }

      // * Buscar usuario por correo
      const [usuarios] = await pool.query(
        `SELECT id, nombre, correo, contrasena_hash, rol, activo 
         FROM usuarios WHERE correo = ?`,
        [correo.toLowerCase()]
      );

      if (usuarios.length === 0) {
        return respuesta.status(401).json({
          exito: false,
          mensaje: 'Credenciales incorrectas'
        });
      }

      const usuario = usuarios[0];

      // * Verificar si el usuario está activo
      if (!usuario.activo) {
        return respuesta.status(403).json({
          exito: false,
          mensaje: 'Cuenta desactivada. Contacta al administrador.'
        });
      }

      // * Verificar contraseña
      const contrasenaValida = await bcrypt.compare(contrasena, usuario.contrasena_hash);
      
      if (!contrasenaValida) {
        return respuesta.status(401).json({
          exito: false,
          mensaje: 'Credenciales incorrectas'
        });
      }

      // * Generar token JWT
      const token = jwt.sign(
        { id: usuario.id, correo: usuario.correo, rol: usuario.rol },
        process.env.JWT_SECRETO,
        { expiresIn: process.env.JWT_EXPIRACION || '24h' }
      );

      respuesta.json({
        exito: true,
        mensaje: 'Inicio de sesión exitoso',
        datos: {
          id: usuario.id,
          nombre: usuario.nombre,
          correo: usuario.correo,
          rol: usuario.rol
        },
        token
      });

    } catch (error) {
      console.error('❌ Error en login:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al iniciar sesión'
      });
    }
  }

  /**
   * ? Obtener perfil del usuario autenticado
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async obtenerPerfil(peticion, respuesta) {
    try {
      const usuarioId = peticion.usuario.id;

      const [usuarios] = await pool.query(
        `SELECT id, nombre, correo, rol, telefono, direccion, fecha_creacion 
         FROM usuarios WHERE id = ?`,
        [usuarioId]
      );

      if (usuarios.length === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Usuario no encontrado'
        });
      }

      respuesta.json({
        exito: true,
        datos: usuarios[0]
      });

    } catch (error) {
      console.error('❌ Error al obtener perfil:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al obtener perfil'
      });
    }
  }

  /**
   * ? Actualizar perfil del usuario
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async actualizarPerfil(peticion, respuesta) {
    try {
      const usuarioId = peticion.usuario.id;
      const { nombre, telefono, direccion } = peticion.body;

      // * Validar que al menos un campo esté presente
      if (!nombre && !telefono && !direccion) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'Debes proporcionar al menos un campo para actualizar'
        });
      }

      // * Construir consulta dinámica
      const campos = [];
      const valores = [];

      if (nombre) {
        campos.push('nombre = ?');
        valores.push(nombre.trim());
      }
      if (telefono !== undefined) {
        campos.push('telefono = ?');
        valores.push(telefono || null);
      }
      if (direccion !== undefined) {
        campos.push('direccion = ?');
        valores.push(direccion || null);
      }

      valores.push(usuarioId);

      await pool.query(
        `UPDATE usuarios SET ${campos.join(', ')} WHERE id = ?`,
        valores
      );

      respuesta.json({
        exito: true,
        mensaje: 'Perfil actualizado correctamente'
      });

    } catch (error) {
      console.error('❌ Error al actualizar perfil:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al actualizar perfil'
      });
    }
  }

  /**
   * ? Cambiar contraseña
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async cambiarContrasena(peticion, respuesta) {
    try {
      const usuarioId = peticion.usuario.id;
      const { contrasenaActual, contrasenaNueva } = peticion.body;

      // * Validar campos
      if (!contrasenaActual || !contrasenaNueva) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'Contraseña actual y nueva son obligatorias'
        });
      }

      if (contrasenaNueva.length < 6) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'La nueva contraseña debe tener al menos 6 caracteres'
        });
      }

      // * Obtener contraseña actual del usuario
      const [usuarios] = await pool.query(
        'SELECT contrasena_hash FROM usuarios WHERE id = ?',
        [usuarioId]
      );

      if (usuarios.length === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Usuario no encontrado'
        });
      }

      // * Verificar contraseña actual
      const contrasenaValida = await bcrypt.compare(contrasenaActual, usuarios[0].contrasena_hash);
      
      if (!contrasenaValida) {
        return respuesta.status(401).json({
          exito: false,
          mensaje: 'Contraseña actual incorrecta'
        });
      }

      // * Encriptar nueva contraseña
      const nuevaHash = await bcrypt.hash(contrasenaNueva, 10);

      await pool.query(
        'UPDATE usuarios SET contrasena_hash = ? WHERE id = ?',
        [nuevaHash, usuarioId]
      );

      respuesta.json({
        exito: true,
        mensaje: 'Contraseña actualizada correctamente'
      });

    } catch (error) {
      console.error('❌ Error al cambiar contraseña:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al cambiar contraseña'
      });
    }
  }
}

// =====================================================
// ? DEFINICIÓN DE RUTAS
// =====================================================

// * Rutas públicas
enrutador.post('/registro', ControladorAutenticacion.registrar);
enrutador.post('/login', ControladorAutenticacion.login);

// * Rutas protegidas (requieren autenticación)
enrutador.get('/perfil', verificarToken, ControladorAutenticacion.obtenerPerfil);
enrutador.put('/perfil', verificarToken, ControladorAutenticacion.actualizarPerfil);
enrutador.put('/contrasena', verificarToken, ControladorAutenticacion.cambiarContrasena);

module.exports = enrutador;
