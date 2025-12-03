/**
 * ? Módulo de Productos - API REST
 * @description CRUD completo de productos con filtros y paginación
 * @version 1.0.0
 * 
 * * Endpoints:
 * * GET    /                - Listar productos con filtros
 * * GET    /:id             - Obtener producto por ID
 * * GET    /categorias      - Listar categorías
 * * POST   /                - Crear producto (admin)
 * * PUT    /:id             - Actualizar producto (admin)
 * * DELETE /:id             - Eliminar producto (admin)
 */

const express = require('express');
const { pool } = require('../db');
const { verificarToken, verificarAdmin, tokenOpcional } = require('../middleware/autenticacion');

const enrutador = express.Router();

// =====================================================
// ? CLASE: ControladorProductos
// ? Maneja la lógica de gestión de productos
// =====================================================

class ControladorProductos {
  /**
   * ? Listar productos con filtros y paginación
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async listar(peticion, respuesta) {
    try {
      const {
        pagina = 1,
        limite = 12,
        categoria,
        busqueda,
        precioMin,
        precioMax,
        ordenar = 'fecha_creacion',
        direccion = 'DESC',
        destacados
      } = peticion.query;

      // * Construir consulta con filtros
      let consulta = `
        SELECT 
          p.id,
          p.nombre,
          p.descripcion,
          p.precio,
          p.precio_oferta,
          p.existencias,
          p.imagen_url,
          p.destacado,
          p.activo,
          p.fecha_creacion,
          c.id AS categoria_id,
          c.nombre AS categoria_nombre,
          COALESCE(AVG(r.calificacion), 0) AS calificacion_promedio,
          COUNT(r.id) AS total_resenas
        FROM productos p
        LEFT JOIN categorias c ON p.categoria_id = c.id
        LEFT JOIN resenas r ON p.id = r.producto_id
        WHERE p.activo = TRUE
      `;
      
      const parametros = [];

      // * Filtro por categoría
      if (categoria) {
        consulta += ' AND p.categoria_id = ?';
        parametros.push(categoria);
      }

      // * Filtro por búsqueda
      if (busqueda) {
        consulta += ' AND (p.nombre LIKE ? OR p.descripcion LIKE ?)';
        const terminoBusqueda = `%${busqueda}%`;
        parametros.push(terminoBusqueda, terminoBusqueda);
      }

      // * Filtro por rango de precios
      if (precioMin) {
        consulta += ' AND p.precio >= ?';
        parametros.push(parseFloat(precioMin));
      }
      if (precioMax) {
        consulta += ' AND p.precio <= ?';
        parametros.push(parseFloat(precioMax));
      }

      // * Filtro por destacados
      if (destacados === 'true') {
        consulta += ' AND p.destacado = TRUE';
      }

      // * Agrupar por producto
      consulta += ' GROUP BY p.id';

      // * Ordenamiento
      const camposValidos = ['precio', 'nombre', 'fecha_creacion', 'calificacion_promedio'];
      const campoOrden = camposValidos.includes(ordenar) ? ordenar : 'fecha_creacion';
      const direccionOrden = direccion.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      consulta += ` ORDER BY ${campoOrden} ${direccionOrden}`;

      // * Paginación
      const limiteNum = Math.min(parseInt(limite) || 12, 50);
      const paginaNum = Math.max(parseInt(pagina) || 1, 1);
      const offset = (paginaNum - 1) * limiteNum;
      
      consulta += ' LIMIT ? OFFSET ?';
      parametros.push(limiteNum, offset);

      // * Ejecutar consulta principal
      const [productos] = await pool.query(consulta, parametros);

      // * Contar total de productos (sin paginación)
      let consultaTotal = `
        SELECT COUNT(DISTINCT p.id) AS total
        FROM productos p
        WHERE p.activo = TRUE
      `;
      const parametrosTotal = [];

      if (categoria) {
        consultaTotal += ' AND p.categoria_id = ?';
        parametrosTotal.push(categoria);
      }
      if (busqueda) {
        consultaTotal += ' AND (p.nombre LIKE ? OR p.descripcion LIKE ?)';
        parametrosTotal.push(`%${busqueda}%`, `%${busqueda}%`);
      }
      if (precioMin) {
        consultaTotal += ' AND p.precio >= ?';
        parametrosTotal.push(parseFloat(precioMin));
      }
      if (precioMax) {
        consultaTotal += ' AND p.precio <= ?';
        parametrosTotal.push(parseFloat(precioMax));
      }
      if (destacados === 'true') {
        consultaTotal += ' AND p.destacado = TRUE';
      }

      const [resultadoTotal] = await pool.query(consultaTotal, parametrosTotal);
      const totalProductos = resultadoTotal[0].total;
      const totalPaginas = Math.ceil(totalProductos / limiteNum);

      respuesta.json({
        exito: true,
        datos: productos,
        paginacion: {
          paginaActual: paginaNum,
          totalPaginas,
          totalProductos,
          productosPorina: limiteNum
        }
      });

    } catch (error) {
      console.error('❌ Error al listar productos:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al obtener productos'
      });
    }
  }

  /**
   * ? Obtener producto por ID
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async obtenerPorId(peticion, respuesta) {
    try {
      const { id } = peticion.params;

      const [productos] = await pool.query(
        `SELECT 
          p.*,
          c.nombre AS categoria_nombre,
          COALESCE(AVG(r.calificacion), 0) AS calificacion_promedio,
          COUNT(r.id) AS total_resenas
        FROM productos p
        LEFT JOIN categorias c ON p.categoria_id = c.id
        LEFT JOIN resenas r ON p.id = r.producto_id
        WHERE p.id = ?
        GROUP BY p.id`,
        [id]
      );

      if (productos.length === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Producto no encontrado'
        });
      }

      respuesta.json({
        exito: true,
        datos: productos[0]
      });

    } catch (error) {
      console.error('❌ Error al obtener producto:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al obtener producto'
      });
    }
  }

  /**
   * ? Listar categorías
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async listarCategorias(peticion, respuesta) {
    try {
      const [categorias] = await pool.query(
        `SELECT c.*, COUNT(p.id) AS total_productos
         FROM categorias c
         LEFT JOIN productos p ON c.id = p.categoria_id AND p.activo = TRUE
         WHERE c.activa = TRUE
         GROUP BY c.id
         ORDER BY c.nombre`
      );

      respuesta.json({
        exito: true,
        datos: categorias
      });

    } catch (error) {
      console.error('❌ Error al listar categorías:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al obtener categorías'
      });
    }
  }

  /**
   * ? Crear nuevo producto (solo administradores)
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async crear(peticion, respuesta) {
    try {
      const {
        nombre,
        descripcion,
        precio,
        precioOferta,
        existencias,
        imagenUrl,
        categoriaId,
        destacado
      } = peticion.body;

      // * Validar campos requeridos
      if (!nombre || !precio) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'Nombre y precio son obligatorios'
        });
      }

      const [resultado] = await pool.query(
        `INSERT INTO productos 
         (nombre, descripcion, precio, precio_oferta, existencias, imagen_url, categoria_id, destacado)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          nombre.trim(),
          descripcion || null,
          parseFloat(precio),
          precioOferta ? parseFloat(precioOferta) : null,
          parseInt(existencias) || 0,
          imagenUrl || null,
          categoriaId || null,
          destacado || false
        ]
      );

      respuesta.status(201).json({
        exito: true,
        mensaje: 'Producto creado exitosamente',
        datos: { id: resultado.insertId }
      });

    } catch (error) {
      console.error('❌ Error al crear producto:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al crear producto'
      });
    }
  }

  /**
   * ? Actualizar producto (solo administradores)
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async actualizar(peticion, respuesta) {
    try {
      const { id } = peticion.params;
      const campos = peticion.body;

      // * Verificar que el producto existe
      const [producto] = await pool.query(
        'SELECT id FROM productos WHERE id = ?',
        [id]
      );

      if (producto.length === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Producto no encontrado'
        });
      }

      // * Construir consulta dinámica
      const actualizaciones = [];
      const valores = [];

      const camposPermitidos = {
        nombre: 'nombre',
        descripcion: 'descripcion',
        precio: 'precio',
        precioOferta: 'precio_oferta',
        existencias: 'existencias',
        imagenUrl: 'imagen_url',
        categoriaId: 'categoria_id',
        destacado: 'destacado',
        activo: 'activo'
      };

      for (const [clave, columna] of Object.entries(camposPermitidos)) {
        if (campos[clave] !== undefined) {
          actualizaciones.push(`${columna} = ?`);
          valores.push(campos[clave]);
        }
      }

      if (actualizaciones.length === 0) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'No se proporcionaron campos para actualizar'
        });
      }

      valores.push(id);

      await pool.query(
        `UPDATE productos SET ${actualizaciones.join(', ')} WHERE id = ?`,
        valores
      );

      respuesta.json({
        exito: true,
        mensaje: 'Producto actualizado correctamente'
      });

    } catch (error) {
      console.error('❌ Error al actualizar producto:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al actualizar producto'
      });
    }
  }

  /**
   * ? Eliminar producto (solo administradores)
   * @param {Request} peticion - Objeto de petición Express
   * @param {Response} respuesta - Objeto de respuesta Express
   */
  static async eliminar(peticion, respuesta) {
    try {
      const { id } = peticion.params;

      // * Soft delete - marcar como inactivo
      const [resultado] = await pool.query(
        'UPDATE productos SET activo = FALSE WHERE id = ?',
        [id]
      );

      if (resultado.affectedRows === 0) {
        return respuesta.status(404).json({
          exito: false,
          mensaje: 'Producto no encontrado'
        });
      }

      respuesta.json({
        exito: true,
        mensaje: 'Producto eliminado correctamente'
      });

    } catch (error) {
      console.error('❌ Error al eliminar producto:', error.message);
      respuesta.status(500).json({
        exito: false,
        mensaje: 'Error al eliminar producto'
      });
    }
  }
}

// =====================================================
// ? DEFINICIÓN DE RUTAS
// =====================================================

// * Rutas públicas
enrutador.get('/', ControladorProductos.listar);
enrutador.get('/categorias', ControladorProductos.listarCategorias);
enrutador.get('/:id', ControladorProductos.obtenerPorId);

// * Rutas protegidas (solo administradores)
enrutador.post('/', verificarToken, verificarAdmin, ControladorProductos.crear);
enrutador.put('/:id', verificarToken, verificarAdmin, ControladorProductos.actualizar);
enrutador.delete('/:id', verificarToken, verificarAdmin, ControladorProductos.eliminar);

module.exports = enrutador;
