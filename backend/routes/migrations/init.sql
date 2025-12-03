-- =====================================================
-- Base de Datos: mi_tienda_db
-- Sistema de Tienda Online con Autenticación, 
-- Productos, Reviews y Órdenes
-- =====================================================

CREATE DATABASE IF NOT EXISTS mi_tienda_db;
USE mi_tienda_db;

-- =====================================================
-- Tabla de Usuarios
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  email VARCHAR(200) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer', 'admin') DEFAULT 'customer',
  phone VARCHAR(20),
  address TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabla de Categorías de Productos
-- =====================================================
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabla de Productos
-- =====================================================
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  stock INT DEFAULT 0,
  image_url VARCHAR(300),
  category_id INT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  INDEX idx_category (category_id),
  INDEX idx_active (is_active),
  INDEX idx_price (price)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabla de Reviews/Opiniones de Productos
-- =====================================================
CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  rating TINYINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_product (user_id, product_id),
  INDEX idx_product (product_id),
  INDEX idx_user (user_id),
  INDEX idx_rating (rating)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabla de Órdenes/Pedidos
-- =====================================================
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  status ENUM('pending', 'paid', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
  payment_method VARCHAR(50),
  shipping_address TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabla de Detalles de Órdenes (Items del carrito)
-- =====================================================
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_order (order_id),
  INDEX idx_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Insertar Categorías de Ejemplo
-- =====================================================
INSERT INTO categories (name, description) VALUES
('Lácteos', 'Productos lácteos y derivados'),
('Frutas', 'Frutas frescas y naturales'),
('Bebidas', 'Bebidas y jugos naturales'),
('Chocolates', 'Chocolates y dulces'),
('Vegetales', 'Vegetales frescos'),
('Snacks', 'Snacks y frutos secos');

-- =====================================================
-- Insertar Productos de Ejemplo
-- =====================================================
INSERT INTO products (name, description, price, stock, image_url, category_id) VALUES
('Leche de Soya', 'Leche de soya de calidad premium', 6000.00, 50, 'imagenes/pr1.png', 1),
('Fresas', 'Fresas frescas de calidad premium', 6000.00, 30, 'imagenes/pr2.png', 2),
('Almendras', 'Almendras naturales de calidad premium', 5000.00, 40, 'imagenes/pr3.png', 6),
('Jugo Natural de Uva', 'Jugo natural de uva de calidad premium', 3000.00, 60, 'imagenes/pr4.png', 3),
('Carlos V', 'Chocolate Carlos V de calidad premium', 3000.00, 100, 'imagenes/pr5.png', 4),
('Vegetales', 'Mix de vegetales frescos de calidad premium', 6000.00, 25, 'imagenes/pr6.png', 5),
('Florentinas', 'Galletas Florentinas de calidad premium', 1900.00, 80, 'imagenes/pr7.png', 6),
('Leche en Caja', 'Leche en caja de calidad premium', 2500.00, 70, 'imagenes/pr8.png', 1),
('Xiocolat', 'Chocolate Xiocolat de calidad premium', 6000.00, 45, 'imagenes/pr9.png', 4),
('Crunch', 'Chocolate Crunch de calidad premium', 10000.00, 55, 'imagenes/pr10.png', 4),
('Maíz Tierno', 'Maíz tierno fresco de calidad premium', 7000.00, 35, 'imagenes/pr11.png', 5),
('Fruto Seco', 'Mix de frutos secos de calidad premium', 3000.00, 65, 'imagenes/pr12.png', 6);

-- =====================================================
-- Insertar Usuario Admin de Ejemplo
-- =====================================================
-- Password: admin123 (hash bcrypt)
INSERT INTO users (name, email, password_hash, role) VALUES
('Administrador', 'admin@supertienda.com', '$2b$10$5QEbHqPxPvEzPqgZsZq4/.QkTVqFMTGhZQq6rZ8YqZcLqF1qG7XHe', 'admin');