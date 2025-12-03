/**
 * ? Módulo de Reseñas - API REST
 * @description CRUD de reseñas con calificaciones de 1-5 estrellas
 * @version 1.0.0
 * 
 * * Endpoints:
 * * GET    /producto/:id    - Obtener reseñas de un producto
 * * GET    /usuario         - Obtener reseñas del usuario actual
 * * POST   /                - Crear reseña
 * * PUT    /:id             - Actualizar reseña propia
 * * DELETE /:id             - Eliminar reseña propia
 */

const express = require('express');
const { pool } = require('../db');
const { verificarToken, tokenOpcional } = require('../middleware/autenticacion');

const enrutador = express.Router();

// =====================================================
// ? CLASE: ControladorResenas
// ? Maneja la lógica de reseñas de productos
// =====================================================

class ControladorResenas {
  /**
   * ? Obtener reseñas de un producto
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async obtenerPorProducto(peticion, respuesta) {
    try {
      const { id } = peticion.params;
      const { pagina = 1, limite = 10 } = peticion.query;

      // * Obtener reseñas con información del usuario
      const limiteNum = Math.min(parseInt(limite) || 10, 50);
      const paginaNum = Math.max(parseInt(pagina) || 1, 1);
      const offset = (paginaNum - 1) * limiteNum;

      const [resenas] = await pool.query(
        `SELECT 
          r.id,
          r.calificacion,
          r.comentario,
          r.fecha_creacion,
          u.id AS usuario_id,
          u.nombre AS usuario_nombre
        FROM resenas r
        JOIN usuarios u ON r.usuario_id = u.id
        WHERE r.producto_id = ? AND r.aprobada = TRUE
        ORDER BY r.fecha_creacion DESC
        LIMIT ? OFFSET ?`,
        [id, limiteNum, offset]
      );

      // * Obtener estadísticas del producto
      const [estadisticas] = await pool.query(
        `SELECT 
          COUNT(*) AS total_resenas,
          COALESCE(AVG(calificacion), 0) AS calificacion_promedio,
          SUM(CASE WHEN calificacion = 5 THEN 1 ELSE 0 END) AS cinco_estrellas,
          SUM(CASE WHEN calificacion = 4 THEN 1 ELSE 0 END) AS cuatro_estrellas,
          SUM(CASE WHEN calificacion = 3 THEN 1 ELSE 0 END) AS tres_estrellas,
          SUM(CASE WHEN calificacion = 2 THEN 1 ELSE 0 END) AS dos_estrellas,
          SUM(CASE WHEN calificacion = 1 THEN 1 ELSE 0 END) AS una_estrella
        FROM resenas
        WHERE producto_id = ? AND aprobada = TRUE`,
        [id]
      );

      // * Contar total para paginación
      const [total] = await pool.query(
        'SELECT COUNT(*) AS total FROM resenas WHERE producto_id = ? AND aprobada = TRUE',
        [id]
      );

      respuesta.json({
        exito: true,
        datos: resenas,
        estadisticas: estadisticas[0],
        paginacion: {
          paginaActual: paginaNum,
          totalPaginas: Math.ceil(total[0].total / limiteNum),
          totalResenas: total[0].total
        }
      });

    } catch (error) {
      console.error('❌ Error al obtener reseñas:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al obtener reseñas'
      });
    }
  }

  /**
   * ? Obtener reseñas del usuario actual
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async obtenerDelUsuario(peticion, respuesta) {
    try {
      const usuarioId = peticion.usuario.id;

      const [resenas] = await pool.query(
        `SELECT 
          r.*,
          p.nombre AS producto_nombre,
          p.imagen_url AS producto_imagen
        FROM resenas r
        JOIN productos p ON r.producto_id = p.id
        WHERE r.usuario_id = ?
        ORDER BY r.fecha_creacion DESC`,
        [usuarioId]
      );

      respuesta.json({
        exito: true,
        datos: resenas
      });

    } catch (error) {
      console.error('❌ Error al obtener reseñas del usuario:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al obtener reseñas'
      });
    }
  }

  /**
   * ? Crear nueva reseña
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async crear(peticion, respuesta) {
    try {
      const usuarioId = peticion.usuario.id;
      const { productoId, calificacion, comentario } = peticion.body;

      // * Validar campos requeridos
      if (!productoId || !calificacion) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'Producto y calificación son obligatorios'
        });
      }

      // * Validar calificación (1-5)
      const calificacionNum = parseInt(calificacion);
      if (calificacionNum < 1 || calificacionNum > 5) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'La calificación debe estar entre 1 y 5'
        });
      }

      // * Verificar que el producto existe
      const [producto] = await pool.query(
        'SELECT id FROM productos WHERE id = ? AND activo = TRUE',
        [productoId]
      );

      if (producto.length === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Producto no encontrado'
        });
      }

      // * Verificar si el usuario ya tiene una reseña para este producto
      const [resenaExistente] = await pool.query(
        'SELECT id FROM resenas WHERE usuario_id = ? AND producto_id = ?',
        [usuarioId, productoId]
      );

      if (resenaExistente.length > 0) {
        return respuesta.status(409).json({
          exito: false,
          mensaje: 'Ya has dejado una reseña para este producto. Puedes editarla.'
        });
      }

      // * Crear reseña
      const [resultado] = await pool.query(
        `INSERT INTO resenas (usuario_id, producto_id, calificacion, comentario)
         VALUES (?, ?, ?, ?)`,
        [usuarioId, productoId, calificacionNum, comentario || null]
      );

      respuesta.status(201).json({
        exito: true,
        mensaje: 'Reseña creada exitosamente',
        datos: { id: resultado.insertId }
      });

    } catch (error) {
      console.error('❌ Error al crear reseña:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al crear reseña'
      });
    }
  }

  /**
   * ? Actualizar reseña propia
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async actualizar(peticion, respuesta) {
    try {
      const { id } = peticion.params;
      const usuarioId = peticion.usuario.id;
      const { calificacion, comentario } = peticion.body;

      // * Verificar que la reseña existe y pertenece al usuario
      const [resena] = await pool.query(
        'SELECT id FROM resenas WHERE id = ? AND usuario_id = ?',
        [id, usuarioId]
      );

      if (resena.length === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Reseña no encontrada o no tienes permiso para editarla'
        });
      }

      // * Validar calificación si se proporciona
      if (calificacion !== undefined) {
        const calificacionNum = parseInt(calificacion);
        if (calificacionNum < 1 || calificacionNum > 5) {
          return respuesta.status(400).json({
            exito: false,
            mensaje: 'La calificación debe estar entre 1 y 5'
          });
        }
      }

      // * Actualizar reseña
      const campos = [];
      const valores = [];

      if (calificacion !== undefined) {
        campos.push('calificacion = ?');
        valores.push(parseInt(calificacion));
      }
      if (comentario !== undefined) {
        campos.push('comentario = ?');
        valores.push(comentario || null);
      }

      if (campos.length === 0) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'No se proporcionaron campos para actualizar'
        });
      }

      valores.push(id);

      await pool.query(
        `UPDATE resenas SET ${campos.join(', ')} WHERE id = ?`,
        valores
      );

      respuesta.json({
        exito: true,
        mensaje: 'Reseña actualizada correctamente'
      });

    } catch (error) {
      console.error('❌ Error al actualizar reseña:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al actualizar reseña'
      });
    }
  }

  /**
   * ? Eliminar reseña propia
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async eliminar(peticion, respuesta) {
    try {
      const { id } = peticion.params;
      const usuarioId = peticion.usuario.id;
      const esAdmin = peticion.usuario.rol === 'administrador';

      // * Construir consulta según rol
      let consulta = 'DELETE FROM resenas WHERE id = ?';
      const parametros = [id];

      if (!esAdmin) {
        consulta += ' AND usuario_id = ?';
        parametros.push(usuarioId);
      }

      const [resultado] = await pool.query(consulta, parametros);

      if (resultado.affectedRows === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Reseña no encontrada o no tienes permiso para eliminarla'
        });
      }

      respuesta.json({
        exito: true,
        mensaje: 'Reseña eliminada correctamente'
      });

    } catch (error) {
      console.error('❌ Error al eliminar reseña:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al eliminar reseña'
      });
    }
  }
}

// =====================================================
// ? DEFINICIÓN DE RUTAS
// =====================================================

// * Rutas públicas
enrutador.get('/producto/:id', ControladorResenas.obtenerPorProducto);

// * Rutas protegidas
enrutador.get('/usuario', verificarToken, ControladorResenas.obtenerDelUsuario);
enrutador.post('/', verificarToken, ControladorResenas.crear);
enrutador.put('/:id', verificarToken, ControladorResenas.actualizar);
enrutador.delete('/:id', verificarToken, ControladorResenas.eliminar);

module.exports = enrutador;
