-- =====================================================
-- ? BASE DE DATOS: super_tienda_db
-- ? Sistema de Tienda Online Profesional
-- ? Versión: 1.0.0
-- ? Fecha: 2024
-- =====================================================
-- * Incluye:
-- * - Gestión de usuarios con roles
-- * - Catálogo de productos por categorías
-- * - Sistema de reseñas con calificaciones
-- * - Gestión de órdenes y carrito de compras
-- =====================================================

-- ! Eliminar base de datos si existe (solo para desarrollo)
DROP DATABASE IF EXISTS super_tienda_db;

-- * Crear base de datos con codificación UTF-8
CREATE DATABASE super_tienda_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE super_tienda_db;

-- =====================================================
-- ? TABLA: usuarios
-- ? Almacena información de usuarios del sistema
-- =====================================================
CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Identificador único del usuario',
  nombre VARCHAR(200) NOT NULL COMMENT 'Nombre completo del usuario',
  correo VARCHAR(200) UNIQUE NOT NULL COMMENT 'Correo electrónico único',
  contrasena_hash VARCHAR(255) NOT NULL COMMENT 'Contraseña encriptada con bcrypt',
  rol ENUM('cliente', 'administrador') DEFAULT 'cliente' COMMENT 'Rol del usuario en el sistema',
  telefono VARCHAR(20) DEFAULT NULL COMMENT 'Número de teléfono',
  direccion TEXT DEFAULT NULL COMMENT 'Dirección de envío',
  activo BOOLEAN DEFAULT TRUE COMMENT 'Estado del usuario',
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Fecha de registro',
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_correo (correo),
  INDEX idx_rol (rol),
  INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Tabla principal de usuarios del sistema';

-- =====================================================
-- ? TABLA: categorias
-- ? Categorías para organizar los productos
-- =====================================================
CREATE TABLE categorias (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Identificador único de la categoría',
  nombre VARCHAR(100) NOT NULL COMMENT 'Nombre de la categoría',
  descripcion TEXT DEFAULT NULL COMMENT 'Descripción de la categoría',
  icono VARCHAR(100) DEFAULT NULL COMMENT 'Clase de icono o URL de imagen',
  activa BOOLEAN DEFAULT TRUE COMMENT 'Estado de la categoría',
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_activa (activa)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Categorías de productos';

-- =====================================================
-- ? TABLA: productos
-- ? Catálogo de productos de la tienda
-- =====================================================
CREATE TABLE productos (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Identificador único del producto',
  nombre VARCHAR(200) NOT NULL COMMENT 'Nombre del producto',
  descripcion TEXT DEFAULT NULL COMMENT 'Descripción detallada',
  precio DECIMAL(12,2) NOT NULL COMMENT 'Precio en pesos colombianos',
  precio_oferta DECIMAL(12,2) DEFAULT NULL COMMENT 'Precio con descuento si aplica',
  existencias INT DEFAULT 0 COMMENT 'Cantidad en inventario',
  imagen_url VARCHAR(300) DEFAULT NULL COMMENT 'Ruta de la imagen del producto',
  categoria_id INT DEFAULT NULL COMMENT 'Categoría del producto',
  destacado BOOLEAN DEFAULT FALSE COMMENT 'Producto destacado en inicio',
  activo BOOLEAN DEFAULT TRUE COMMENT 'Producto disponible para venta',
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE SET NULL,
  INDEX idx_categoria (categoria_id),
  INDEX idx_activo (activo),
  INDEX idx_destacado (destacado),
  INDEX idx_precio (precio)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Catálogo de productos de la tienda';

-- =====================================================
-- ? TABLA: resenas
-- ? Opiniones y calificaciones de productos
-- =====================================================
CREATE TABLE resenas (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Identificador único de la reseña',
  usuario_id INT NOT NULL COMMENT 'Usuario que escribió la reseña',
  producto_id INT NOT NULL COMMENT 'Producto reseñado',
  calificacion TINYINT NOT NULL COMMENT 'Calificación de 1 a 5 estrellas',
  comentario TEXT DEFAULT NULL COMMENT 'Comentario del usuario',
  aprobada BOOLEAN DEFAULT TRUE COMMENT 'Reseña aprobada para mostrar',
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE,
  UNIQUE KEY uk_usuario_producto (usuario_id, producto_id),
  INDEX idx_producto (producto_id),
  INDEX idx_calificacion (calificacion),
  
  CONSTRAINT chk_calificacion CHECK (calificacion >= 1 AND calificacion <= 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Reseñas y calificaciones de productos';

-- =====================================================
-- ? TABLA: ordenes
-- ? Pedidos realizados por los usuarios
-- =====================================================
CREATE TABLE ordenes (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Número de orden',
  usuario_id INT NOT NULL COMMENT 'Usuario que realizó el pedido',
  total DECIMAL(12,2) NOT NULL COMMENT 'Total del pedido',
  estado ENUM('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado') 
    DEFAULT 'pendiente' COMMENT 'Estado actual del pedido',
  metodo_pago VARCHAR(50) DEFAULT NULL COMMENT 'Método de pago utilizado',
  direccion_envio TEXT DEFAULT NULL COMMENT 'Dirección de entrega',
  notas TEXT DEFAULT NULL COMMENT 'Notas adicionales del pedido',
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  INDEX idx_usuario (usuario_id),
  INDEX idx_estado (estado),
  INDEX idx_fecha (fecha_creacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Órdenes de compra';

-- =====================================================
-- ? TABLA: orden_items
-- ? Productos incluidos en cada orden
-- =====================================================
CREATE TABLE orden_items (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Identificador del item',
  orden_id INT NOT NULL COMMENT 'Orden a la que pertenece',
  producto_id INT NOT NULL COMMENT 'Producto comprado',
  cantidad INT NOT NULL DEFAULT 1 COMMENT 'Cantidad comprada',
  precio_unitario DECIMAL(12,2) NOT NULL COMMENT 'Precio al momento de la compra',
  subtotal DECIMAL(12,2) NOT NULL COMMENT 'Subtotal del item',
  
  FOREIGN KEY (orden_id) REFERENCES ordenes(id) ON DELETE CASCADE,
  FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE,
  INDEX idx_orden (orden_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Items de las órdenes de compra';

-- =====================================================
-- ? DATOS INICIALES: Categorías
-- =====================================================
INSERT INTO categorias (nombre, descripcion, icono) VALUES
('Lácteos', 'Productos lácteos frescos y derivados', '🥛'),
('Frutas', 'Frutas frescas y naturales de temporada', '🍓'),
('Bebidas', 'Bebidas, jugos naturales y refrescos', '🧃'),
('Chocolates', 'Chocolates, dulces y confitería', '🍫'),
('Vegetales', 'Vegetales y verduras frescas', '🥬'),
('Snacks', 'Snacks, frutos secos y botanas', '🥜');

-- =====================================================
-- ? DATOS INICIALES: Productos
-- =====================================================
INSERT INTO productos (nombre, descripcion, precio, existencias, imagen_url, categoria_id, destacado) VALUES
('Leche de Soya', 'Leche de soya orgánica, rica en proteínas y baja en grasas. Ideal para intolerantes a la lactosa.', 6000.00, 50, 'imagenes/pr1.png', 1, TRUE),
('Fresas Premium', 'Fresas frescas seleccionadas, cultivadas sin pesticidas. Perfectas para postres y batidos.', 6000.00, 30, 'imagenes/pr2.png', 2, TRUE),
('Almendras Naturales', 'Almendras crudas sin sal, fuente de vitamina E y grasas saludables.', 5000.00, 40, 'imagenes/pr3.png', 6, FALSE),
('Jugo de Uva Natural', 'Jugo 100% natural de uvas seleccionadas, sin azúcar añadida ni conservantes.', 3000.00, 60, 'imagenes/pr4.png', 3, TRUE),
('Chocolate Carlos V', 'Clásico chocolate mexicano con el sabor de siempre. Presentación individual.', 3000.00, 100, 'imagenes/pr5.png', 4, FALSE),
('Mix de Vegetales', 'Combinación de vegetales frescos listos para cocinar: brócoli, zanahoria y coliflor.', 6000.00, 25, 'imagenes/pr6.png', 5, TRUE),
('Galletas Florentinas', 'Deliciosas galletas artesanales con almendras y chocolate. Caja de 12 unidades.', 1900.00, 80, 'imagenes/pr7.png', 6, FALSE),
('Leche Entera', 'Leche entera pasteurizada, rica en calcio y vitamina D. Presentación de 1 litro.', 2500.00, 70, 'imagenes/pr8.png', 1, FALSE),
('Chocolate Xiocolat', 'Chocolate artesanal premium con cacao colombiano al 70%.', 6000.00, 45, 'imagenes/pr9.png', 4, TRUE),
('Chocolate Crunch', 'Chocolate con arroz inflado crujiente. Barra grande de 100g.', 10000.00, 55, 'imagenes/pr10.png', 4, FALSE),
('Maíz Tierno', 'Mazorcas de maíz tierno fresco, listas para cocinar o asar.', 7000.00, 35, 'imagenes/pr11.png', 5, FALSE),
('Mix Frutos Secos', 'Mezcla premium de nueces, almendras, maní y pasas. Bolsa de 250g.', 3000.00, 65, 'imagenes/pr12.png', 6, TRUE);

-- =====================================================
-- ? DATOS INICIALES: Usuario Administrador
-- ? Correo: admin@supertienda.com
-- ? Contraseña: Admin123
-- =====================================================
-- * Hash generado con bcrypt (10 rounds) para "Admin123"
INSERT INTO usuarios (nombre, correo, contrasena_hash, rol, telefono) VALUES
('Administrador Sistema', 'admin@supertienda.com', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZRGdjGj/n3.Y8kKHdtJ.FhK8ODiIy', 'administrador', '3001234567');

-- =====================================================
-- ? DATOS INICIALES: Usuario de Prueba
-- ? Correo: cliente@test.com
-- ? Contraseña: 123456
-- =====================================================
-- * Hash generado con bcrypt (10 rounds) para "123456"
INSERT INTO usuarios (nombre, correo, contrasena_hash, rol, telefono, direccion) VALUES
('Cliente Prueba', 'cliente@test.com', '$2b$10$EpRnTzVlqHNP0.fUbXUwSOyuiXe/QLSUG6xNekdHgTGmrpHEfIoxm', 'cliente', '3009876543', 'Calle 123 #45-67, Bogotá');

-- =====================================================
-- ? DATOS INICIALES: Reseñas de ejemplo
-- =====================================================
INSERT INTO resenas (usuario_id, producto_id, calificacion, comentario) VALUES
(2, 1, 5, 'Excelente leche de soya, muy buen sabor y textura. La recomiendo totalmente.'),
(2, 2, 4, 'Fresas muy frescas, llegaron en perfecto estado. Volveré a comprar.'),
(2, 4, 5, 'El mejor jugo de uva que he probado, 100% natural sin azúcar añadida.'),
(2, 6, 4, 'Buenos vegetales, frescos y bien empacados. Muy prácticos para cocinar.'),
(2, 9, 5, 'Chocolate artesanal de excelente calidad, el cacao colombiano es increíble.');

-- =====================================================
-- * Script ejecutado correctamente
-- * Base de datos: super_tienda_db
-- =====================================================
SELECT 'Base de datos super_tienda_db creada exitosamente' AS mensaje;
