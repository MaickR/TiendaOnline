/**
 * ? Módulo de Órdenes - API REST
 * @description Gestión de pedidos y proceso de compra
 * @version 1.0.0
 * 
 * * Endpoints:
 * * GET    /              - Listar órdenes del usuario
 * * GET    /:id           - Detalle de una orden
 * * POST   /              - Crear nueva orden (compra)
 * * PUT    /:id/estado    - Actualizar estado (admin)
 * * DELETE /:id           - Cancelar orden
 */

const express = require('express');
const { pool } = require('../db');
const { verificarToken, verificarAdmin } = require('../middleware/autenticacion');

const enrutador = express.Router();

// =====================================================
// ? CLASE: ControladorOrdenes
// ? Maneja la lógica de órdenes de compra
// =====================================================

class ControladorOrdenes {
  /**
   * ? Listar órdenes del usuario
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async listar(peticion, respuesta) {
    try {
      const usuarioId = peticion.usuario.id;
      const esAdmin = peticion.usuario.rol === 'administrador';
      const { estado, pagina = 1, limite = 10 } = peticion.query;

      let consulta = `
        SELECT 
          o.id,
          o.total,
          o.estado,
          o.metodo_pago,
          o.direccion_envio,
          o.notas,
          o.fecha_creacion,
          u.nombre AS usuario_nombre,
          u.correo AS usuario_correo,
          (SELECT COUNT(*) FROM orden_items WHERE orden_id = o.id) AS total_items
        FROM ordenes o
        JOIN usuarios u ON o.usuario_id = u.id
      `;
      
      const parametros = [];

      // * Filtrar por usuario si no es admin
      if (!esAdmin) {
        consulta += ' WHERE o.usuario_id = ?';
        parametros.push(usuarioId);
      } else if (estado) {
        consulta += ' WHERE o.estado = ?';
        parametros.push(estado);
      }

      consulta += ' ORDER BY o.fecha_creacion DESC';

      // * Paginación
      const limiteNum = Math.min(parseInt(limite) || 10, 50);
      const paginaNum = Math.max(parseInt(pagina) || 1, 1);
      const offset = (paginaNum - 1) * limiteNum;

      consulta += ' LIMIT ? OFFSET ?';
      parametros.push(limiteNum, offset);

      const [ordenes] = await pool.query(consulta, parametros);

      respuesta.json({
        exito: true,
        datos: ordenes
      });

    } catch (error) {
      console.error('❌ Error al listar órdenes:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al obtener órdenes'
      });
    }
  }

  /**
   * ? Obtener detalle de una orden
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async obtenerPorId(peticion, respuesta) {
    try {
      const { id } = peticion.params;
      const usuarioId = peticion.usuario.id;
      const esAdmin = peticion.usuario.rol === 'administrador';

      // * Obtener orden
      let consulta = `
        SELECT 
          o.*,
          u.nombre AS usuario_nombre,
          u.correo AS usuario_correo
        FROM ordenes o
        JOIN usuarios u ON o.usuario_id = u.id
        WHERE o.id = ?
      `;
      const parametros = [id];

      if (!esAdmin) {
        consulta += ' AND o.usuario_id = ?';
        parametros.push(usuarioId);
      }

      const [ordenes] = await pool.query(consulta, parametros);

      if (ordenes.length === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Orden no encontrada'
        });
      }

      // * Obtener items de la orden
      const [items] = await pool.query(
        `SELECT 
          oi.*,
          p.nombre AS producto_nombre,
          p.imagen_url AS producto_imagen
        FROM orden_items oi
        JOIN productos p ON oi.producto_id = p.id
        WHERE oi.orden_id = ?`,
        [id]
      );

      respuesta.json({
        exito: true,
        datos: {
          ...ordenes[0],
          items
        }
      });

    } catch (error) {
      console.error('❌ Error al obtener orden:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al obtener orden'
      });
    }
  }

  /**
   * ? Crear nueva orden (proceso de compra)
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async crear(peticion, respuesta) {
    // * Iniciar transacción
    const conexion = await pool.getConnection();
    
    try {
      await conexion.beginTransaction();

      const usuarioId = peticion.usuario.id;
      const { items, metodoPago, direccionEnvio, notas } = peticion.body;

      // * Validar que hay items
      if (!items || !Array.isArray(items) || items.length === 0) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'El carrito está vacío'
        });
      }

      // * Validar dirección
      if (!direccionEnvio) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'La dirección de envío es obligatoria'
        });
      }

      // * Obtener productos y verificar stock
      const productosIds = items.map(item => item.productoId);
      const [productos] = await conexion.query(
        'SELECT id, nombre, precio, existencias FROM productos WHERE id IN (?) AND activo = TRUE',
        [productosIds]
      );

      // * Mapear productos por ID para acceso rápido
      const productosMap = new Map(productos.map(p => [p.id, p]));

      // * Validar stock y calcular total
      let total = 0;
      const itemsValidados = [];

      for (const item of items) {
        const producto = productosMap.get(item.productoId);
        
        if (!producto) {
          await conexion.rollback();
          return respuesta.status(400).json({
            exito: false,
            mensaje: `Producto con ID ${item.productoId} no encontrado`
          });
        }

        const cantidad = parseInt(item.cantidad) || 1;

        if (producto.existencias < cantidad) {
          await conexion.rollback();
          return respuesta.status(400).json({
            exito: false,
            mensaje: `Stock insuficiente para "${producto.nombre}". Disponible: ${producto.existencias}`
          });
        }

        const subtotal = producto.precio * cantidad;
        total += subtotal;

        itemsValidados.push({
          productoId: producto.id,
          cantidad,
          precioUnitario: producto.precio,
          subtotal
        });
      }

      // * Crear orden
      const [resultadoOrden] = await conexion.query(
        `INSERT INTO ordenes (usuario_id, total, metodo_pago, direccion_envio, notas, estado)
         VALUES (?, ?, ?, ?, ?, 'pagado')`,
        [usuarioId, total, metodoPago || 'efectivo', direccionEnvio, notas || null]
      );

      const ordenId = resultadoOrden.insertId;

      // * Insertar items de la orden
      for (const item of itemsValidados) {
        await conexion.query(
          `INSERT INTO orden_items (orden_id, producto_id, cantidad, precio_unitario, subtotal)
           VALUES (?, ?, ?, ?, ?)`,
          [ordenId, item.productoId, item.cantidad, item.precioUnitario, item.subtotal]
        );

        // * Actualizar stock
        await conexion.query(
          'UPDATE productos SET existencias = existencias - ? WHERE id = ?',
          [item.cantidad, item.productoId]
        );
      }

      // * Confirmar transacción
      await conexion.commit();

      respuesta.status(201).json({
        exito: true,
        mensaje: '¡Compra realizada exitosamente!',
        datos: {
          ordenId,
          total,
          estado: 'pagado',
          mensaje: 'Tu pedido ha sido procesado y será enviado pronto.'
        }
      });

    } catch (error) {
      await conexion.rollback();
      console.error('❌ Error al crear orden:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al procesar la compra'
      });
    } finally {
      conexion.release();
    }
  }

  /**
   * ? Actualizar estado de orden (solo admin)
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async actualizarEstado(peticion, respuesta) {
    try {
      const { id } = peticion.params;
      const { estado } = peticion.body;

      const estadosValidos = ['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'];
      
      if (!estado || !estadosValidos.includes(estado)) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: `Estado inválido. Valores permitidos: ${estadosValidos.join(', ')}`
        });
      }

      const [resultado] = await pool.query(
        'UPDATE ordenes SET estado = ? WHERE id = ?',
        [estado, id]
      );

      if (resultado.affectedRows === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Orden no encontrada'
        });
      }

      respuesta.json({
        exito: true,
        mensaje: `Estado actualizado a "${estado}"`
      });

    } catch (error) {
      console.error('❌ Error al actualizar estado:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al actualizar estado'
      });
    }
  }

  /**
   * ? Cancelar orden
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async cancelar(peticion, respuesta) {
    const conexion = await pool.getConnection();
    
    try {
      await conexion.beginTransaction();

      const { id } = peticion.params;
      const usuarioId = peticion.usuario.id;
      const esAdmin = peticion.usuario.rol === 'administrador';

      // * Verificar orden
      let consulta = 'SELECT id, estado FROM ordenes WHERE id = ?';
      const parametros = [id];

      if (!esAdmin) {
        consulta += ' AND usuario_id = ?';
        parametros.push(usuarioId);
      }

      const [ordenes] = await conexion.query(consulta, parametros);

      if (ordenes.length === 0) {
        await conexion.rollback();
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Orden no encontrada'
        });
      }

      if (ordenes[0].estado === 'entregado') {
        await conexion.rollback();
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'No se puede cancelar una orden ya entregada'
        });
      }

      if (ordenes[0].estado === 'cancelado') {
        await conexion.rollback();
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'Esta orden ya está cancelada'
        });
      }

      // * Restaurar stock
      const [items] = await conexion.query(
        'SELECT producto_id, cantidad FROM orden_items WHERE orden_id = ?',
        [id]
      );

      for (const item of items) {
        await conexion.query(
          'UPDATE productos SET existencias = existencias + ? WHERE id = ?',
          [item.cantidad, item.producto_id]
        );
      }

      // * Actualizar estado a cancelado
      await conexion.query(
        "UPDATE ordenes SET estado = 'cancelado' WHERE id = ?",
        [id]
      );

      await conexion.commit();

      respuesta.json({
        exito: true,
        mensaje: 'Orden cancelada correctamente'
      });

    } catch (error) {
      await conexion.rollback();
      console.error('❌ Error al cancelar orden:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al cancelar orden'
      });
    } finally {
      conexion.release();
    }
  }
}

// =====================================================
// ? DEFINICIÓN DE RUTAS
// =====================================================

// * Todas las rutas requieren autenticación
enrutador.use(verificarToken);

enrutador.get('/', ControladorOrdenes.listar);
enrutador.get('/:id', ControladorOrdenes.obtenerPorId);
enrutador.post('/', ControladorOrdenes.crear);
enrutador.put('/:id/estado', verificarAdmin, ControladorOrdenes.actualizarEstado);
enrutador.delete('/:id', ControladorOrdenes.cancelar);

module.exports = enrutador;
