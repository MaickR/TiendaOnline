/**
 * ? Módulo de Usuarios - API REST
 * @description Gestión administrativa de usuarios
 * @version 1.0.0
 * 
 * * Endpoints:
 * * GET    /              - Listar usuarios (admin)
 * * GET    /:id           - Obtener usuario por ID (admin)
 * * PUT    /:id           - Actualizar usuario (admin)
 * * DELETE /:id           - Desactivar usuario (admin)
 */

const express = require('express');
const { pool } = require('../db');
const { verificarToken, verificarAdmin } = require('../middleware/autenticacion');

const enrutador = express.Router();

// =====================================================
// ? CLASE: ControladorUsuarios
// ? Maneja la gestión administrativa de usuarios
// =====================================================

class ControladorUsuarios {
  /**
   * ? Listar usuarios
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async listar(peticion, respuesta) {
    try {
      const { 
        pagina = 1, 
        limite = 20, 
        rol, 
        busqueda,
        activo 
      } = peticion.query;

      let consulta = `
        SELECT 
          id,
          nombre,
          correo,
          rol,
          telefono,
          activo,
          fecha_creacion
        FROM usuarios
        WHERE 1=1
      `;
      
      const parametros = [];

      // * Filtro por rol
      if (rol) {
        consulta += ' AND rol = ?';
        parametros.push(rol);
      }

      // * Filtro por estado
      if (activo !== undefined) {
        consulta += ' AND activo = ?';
        parametros.push(activo === 'true');
      }

      // * Filtro por búsqueda
      if (busqueda) {
        consulta += ' AND (nombre LIKE ? OR correo LIKE ?)';
        const termino = `%${busqueda}%`;
        parametros.push(termino, termino);
      }

      consulta += ' ORDER BY fecha_creacion DESC';

      // * Paginación
      const limiteNum = Math.min(parseInt(limite) || 20, 100);
      const paginaNum = Math.max(parseInt(pagina) || 1, 1);
      const offset = (paginaNum - 1) * limiteNum;

      consulta += ' LIMIT ? OFFSET ?';
      parametros.push(limiteNum, offset);

      const [usuarios] = await pool.query(consulta, parametros);

      // * Contar total
      const [total] = await pool.query(
        'SELECT COUNT(*) AS total FROM usuarios'
      );

      respuesta.json({
        exito: true,
        datos: usuarios,
        paginacion: {
          paginaActual: paginaNum,
          totalPaginas: Math.ceil(total[0].total / limiteNum),
          totalUsuarios: total[0].total
        }
      });

    } catch (error) {
      console.error('❌ Error al listar usuarios:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al obtener usuarios'
      });
    }
  }

  /**
   * ? Obtener usuario por ID
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async obtenerPorId(peticion, respuesta) {
    try {
      const { id } = peticion.params;

      const [usuarios] = await pool.query(
        `SELECT 
          id,
          nombre,
          correo,
          rol,
          telefono,
          direccion,
          activo,
          fecha_creacion,
          fecha_actualizacion
        FROM usuarios
        WHERE id = ?`,
        [id]
      );

      if (usuarios.length === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Usuario no encontrado'
        });
      }

      // * Obtener estadísticas del usuario
      const [estadisticas] = await pool.query(
        `SELECT 
          (SELECT COUNT(*) FROM ordenes WHERE usuario_id = ?) AS total_ordenes,
          (SELECT COALESCE(SUM(total), 0) FROM ordenes WHERE usuario_id = ? AND estado != 'cancelado') AS total_gastado,
          (SELECT COUNT(*) FROM resenas WHERE usuario_id = ?) AS total_resenas
        `,
        [id, id, id]
      );

      respuesta.json({
        exito: true,
        datos: {
          ...usuarios[0],
          estadisticas: estadisticas[0]
        }
      });

    } catch (error) {
      console.error('❌ Error al obtener usuario:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al obtener usuario'
      });
    }
  }

  /**
   * ? Actualizar usuario
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async actualizar(peticion, respuesta) {
    try {
      const { id } = peticion.params;
      const { nombre, telefono, direccion, rol, activo } = peticion.body;

      // * Verificar que el usuario existe
      const [usuario] = await pool.query(
        'SELECT id FROM usuarios WHERE id = ?',
        [id]
      );

      if (usuario.length === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Usuario no encontrado'
        });
      }

      // * Construir actualización dinámica
      const campos = [];
      const valores = [];

      if (nombre !== undefined) {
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
      if (rol !== undefined && ['cliente', 'administrador'].includes(rol)) {
        campos.push('rol = ?');
        valores.push(rol);
      }
      if (activo !== undefined) {
        campos.push('activo = ?');
        valores.push(activo);
      }

      if (campos.length === 0) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'No se proporcionaron campos para actualizar'
        });
      }

      valores.push(id);

      await pool.query(
        `UPDATE usuarios SET ${campos.join(', ')} WHERE id = ?`,
        valores
      );

      respuesta.json({
        exito: true,
        mensaje: 'Usuario actualizado correctamente'
      });

    } catch (error) {
      console.error('❌ Error al actualizar usuario:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al actualizar usuario'
      });
    }
  }

  /**
   * ? Desactivar usuario (soft delete)
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async desactivar(peticion, respuesta) {
    try {
      const { id } = peticion.params;
      const adminId = peticion.usuario.id;

      // * No permitir auto-desactivación
      if (parseInt(id) === adminId) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'No puedes desactivar tu propia cuenta'
        });
      }

      const [resultado] = await pool.query(
        'UPDATE usuarios SET activo = FALSE WHERE id = ?',
        [id]
      );

      if (resultado.affectedRows === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Usuario no encontrado'
        });
      }

      respuesta.json({
        exito: true,
        mensaje: 'Usuario desactivado correctamente'
      });

    } catch (error) {
      console.error('❌ Error al desactivar usuario:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al desactivar usuario'
      });
    }
  }
}

// =====================================================
// ? DEFINICIÓN DE RUTAS
// =====================================================

// * Todas las rutas requieren autenticación de administrador
enrutador.use(verificarToken, verificarAdmin);

enrutador.get('/', ControladorUsuarios.listar);
enrutador.get('/:id', ControladorUsuarios.obtenerPorId);
enrutador.put('/:id', ControladorUsuarios.actualizar);
enrutador.delete('/:id', ControladorUsuarios.desactivar);

module.exports = enrutador;
