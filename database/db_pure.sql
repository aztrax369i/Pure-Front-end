
-- PURE | Base de datos para e-commerce de uniformes profesionales

CREATE DATABASE IF NOT EXISTS pure_ecommerce
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE pure_ecommerce;

-- 1. Seguridad y cuentas
CREATE TABLE roles (
  role_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE,
  description VARCHAR(150)
) ENGINE=InnoDB;

CREATE TABLE users (
  user_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_id BIGINT UNSIGNED NOT NULL,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL COMMENT 'Guardar hash seguro, nunca contraseña en texto plano',
  phone VARCHAR(25),
  professional_sector VARCHAR(80),
  accepts_marketing BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB;

-- 2. Catálogos de clasificación
CREATE TABLE genders (
  gender_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE garment_categories (
  category_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(255),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE garment_types (
  garment_type_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE materials (
  material_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  composition VARCHAR(255) COMMENT 'Composición validada; dejar NULL mientras esté pendiente',
  care_instructions TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE colors (
  color_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL UNIQUE,
  hex_code CHAR(7),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE sizes (
  size_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(12) NOT NULL UNIQUE,
  display_order SMALLINT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

-- 3. Productos y sus variantes
CREATE TABLE products (
  product_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_code VARCHAR(50) NOT NULL UNIQUE COMMENT 'Ej. hom-fil-ares; conserva el ID del catalog.js',
  category_id BIGINT UNSIGNED NOT NULL,
  gender_id BIGINT UNSIGNED NOT NULL,
  garment_type_id BIGINT UNSIGNED NOT NULL,
  model_name VARCHAR(120) NOT NULL,
  product_name VARCHAR(160) NOT NULL,
  description TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES garment_categories(category_id),
  CONSTRAINT fk_products_gender FOREIGN KEY (gender_id) REFERENCES genders(gender_id),
  CONSTRAINT fk_products_type FOREIGN KEY (garment_type_id) REFERENCES garment_types(garment_type_id),
  INDEX idx_products_filters (gender_id, garment_type_id, category_id, is_active),
  FULLTEXT INDEX ft_products_search (product_name, model_name, description)
) ENGINE=InnoDB;

CREATE TABLE product_images (
  image_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id BIGINT UNSIGNED NOT NULL,
  image_url VARCHAR(1000) NOT NULL,
  alt_text VARCHAR(255),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  display_order SMALLINT NOT NULL DEFAULT 0,
  CONSTRAINT fk_images_product FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
  INDEX idx_images_product (product_id, display_order)
) ENGINE=InnoDB;

-- Una variante representa una combinación vendible de material y color.
-- La talla y el stock se administran en variant_sizes.
CREATE TABLE product_variants (
  variant_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id BIGINT UNSIGNED NOT NULL,
  material_id BIGINT UNSIGNED NULL,
  color_id BIGINT UNSIGNED NOT NULL,
  sku VARCHAR(80) NOT NULL UNIQUE,
  price DECIMAL(10,2) NOT NULL,
  compare_at_price DECIMAL(10,2),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_variants_product FOREIGN KEY (product_id) REFERENCES products(product_id),
  CONSTRAINT fk_variants_material FOREIGN KEY (material_id) REFERENCES materials(material_id),
  CONSTRAINT fk_variants_color FOREIGN KEY (color_id) REFERENCES colors(color_id),
  CONSTRAINT chk_variant_price CHECK (price >= 0),
  CONSTRAINT chk_variant_compare_price CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  UNIQUE KEY uq_product_variant (product_id, material_id, color_id)
) ENGINE=InnoDB;

CREATE TABLE variant_sizes (
  variant_size_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  variant_id BIGINT UNSIGNED NOT NULL,
  size_id BIGINT UNSIGNED NOT NULL,
  stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
  reserved_quantity INT UNSIGNED NOT NULL DEFAULT 0,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_variant_sizes_variant FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id),
  CONSTRAINT fk_variant_sizes_size FOREIGN KEY (size_id) REFERENCES sizes(size_id),
  CONSTRAINT chk_reserved_stock CHECK (reserved_quantity <= stock_quantity),
  UNIQUE KEY uq_variant_size (variant_id, size_id)
) ENGINE=InnoDB;

-- Guía de tallas por tipo de prenda. Medidas expresadas en centímetros.
CREATE TABLE size_guides (
  size_guide_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  garment_type_id BIGINT UNSIGNED NOT NULL,
  size_id BIGINT UNSIGNED NOT NULL,
  chest_cm DECIMAL(6,2),
  waist_cm DECIMAL(6,2),
  hip_cm DECIMAL(6,2),
  length_cm DECIMAL(6,2),
  notes VARCHAR(255),
  CONSTRAINT fk_guides_type FOREIGN KEY (garment_type_id) REFERENCES garment_types(garment_type_id),
  CONSTRAINT fk_guides_size FOREIGN KEY (size_id) REFERENCES sizes(size_id),
  UNIQUE KEY uq_guide_type_size (garment_type_id, size_id)
) ENGINE=InnoDB;

-- 4. Direcciones y carrito
CREATE TABLE customer_addresses (
  address_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  recipient_name VARCHAR(160) NOT NULL,
  phone VARCHAR(25),
  postal_code VARCHAR(10) NOT NULL,
  state VARCHAR(100) NOT NULL,
  municipality VARCHAR(100) NOT NULL,
  neighborhood VARCHAR(120) NOT NULL,
  street VARCHAR(150) NOT NULL,
  exterior_number VARCHAR(20) NOT NULL,
  interior_number VARCHAR(20),
  references_text VARCHAR(500),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users(user_id)
) ENGINE=InnoDB;

CREATE TABLE carts (
  cart_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  status ENUM('ACTIVE','CONVERTED','ABANDONED') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  INDEX idx_carts_user_status (user_id, status)
) ENGINE=InnoDB;

CREATE TABLE cart_items (
  cart_item_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cart_id BIGINT UNSIGNED NOT NULL,
  variant_size_id BIGINT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  added_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts(cart_id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_items_variant_size FOREIGN KEY (variant_size_id) REFERENCES variant_sizes(variant_size_id),
  CONSTRAINT chk_cart_quantity CHECK (quantity > 0),
  UNIQUE KEY uq_cart_variant_size (cart_id, variant_size_id)
) ENGINE=InnoDB;

-- 5. Pedidos: snapshot de precio y descripción para preservar el histórico.
CREATE TABLE orders (
  order_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(30) NOT NULL UNIQUE,
  user_id BIGINT UNSIGNED NOT NULL,
  address_id BIGINT UNSIGNED NULL,
  status ENUM('PENDING','CONFIRMED','PREPARING','SHIPPED','DELIVERED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
  shipping_cost DECIMAL(10,2) NOT NULL DEFAULT 0,
  discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  customer_notes VARCHAR(1000),
  placed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT fk_orders_address FOREIGN KEY (address_id) REFERENCES customer_addresses(address_id),
  CONSTRAINT chk_order_amounts CHECK (subtotal >= 0 AND shipping_cost >= 0 AND discount_amount >= 0 AND total >= 0),
  INDEX idx_orders_user_date (user_id, placed_at),
  INDEX idx_orders_status_date (status, placed_at)
) ENGINE=InnoDB;

CREATE TABLE order_items (
  order_item_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  variant_size_id BIGINT UNSIGNED NULL,
  product_code_snapshot VARCHAR(50) NOT NULL,
  product_name_snapshot VARCHAR(160) NOT NULL,
  material_snapshot VARCHAR(100),
  color_snapshot VARCHAR(60),
  size_snapshot VARCHAR(12),
  sku_snapshot VARCHAR(80),
  unit_price DECIMAL(10,2) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  line_total DECIMAL(12,2) NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(order_id),
  CONSTRAINT fk_order_items_variant_size FOREIGN KEY (variant_size_id) REFERENCES variant_sizes(variant_size_id) ON DELETE SET NULL,
  CONSTRAINT chk_order_item_values CHECK (unit_price >= 0 AND quantity > 0 AND line_total >= 0),
  INDEX idx_order_items_order (order_id)
) ENGINE=InnoDB;

CREATE TABLE order_status_history (
  history_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  changed_by BIGINT UNSIGNED NULL,
  previous_status VARCHAR(20),
  new_status VARCHAR(20) NOT NULL,
  comment VARCHAR(500),
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_history_order FOREIGN KEY (order_id) REFERENCES orders(order_id),
  CONSTRAINT fk_order_history_user FOREIGN KEY (changed_by) REFERENCES users(user_id),
  INDEX idx_order_history (order_id, changed_at)
) ENGINE=InnoDB;

-- 6. Pagos y envíos: el proveedor y las opciones reales se definirán posteriormente.
CREATE TABLE payments (
  payment_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  payment_method VARCHAR(50),
  payment_status ENUM('PENDING','AUTHORIZED','PAID','FAILED','REFUNDED') NOT NULL DEFAULT 'PENDING',
  amount DECIMAL(12,2) NOT NULL,
  provider_reference VARCHAR(150),
  paid_at DATETIME,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(order_id),
  CONSTRAINT chk_payment_amount CHECK (amount >= 0),
  INDEX idx_payments_order (order_id)
) ENGINE=InnoDB;

CREATE TABLE shipments (
  shipment_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  carrier VARCHAR(100),
  tracking_number VARCHAR(120),
  shipping_status ENUM('PENDING','LABEL_CREATED','IN_TRANSIT','DELIVERED','RETURNED') NOT NULL DEFAULT 'PENDING',
  shipped_at DATETIME,
  delivered_at DATETIME,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_shipments_order FOREIGN KEY (order_id) REFERENCES orders(order_id),
  UNIQUE KEY uq_shipment_tracking (tracking_number),
  INDEX idx_shipments_order (order_id)
) ENGINE=InnoDB;

-- 7. Movimientos de inventario y consultas de contacto
CREATE TABLE inventory_movements (
  movement_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  variant_size_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NULL,
  movement_type ENUM('INITIAL','PURCHASE','SALE','RETURN','ADJUSTMENT','CANCELLATION') NOT NULL,
  quantity_change INT NOT NULL COMMENT 'Positivo suma existencias; negativo resta existencias',
  reference_type VARCHAR(30),
  reference_id BIGINT UNSIGNED,
  notes VARCHAR(500),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_inventory_variant_size FOREIGN KEY (variant_size_id) REFERENCES variant_sizes(variant_size_id),
  CONSTRAINT fk_inventory_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  INDEX idx_inventory_variant_date (variant_size_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE contact_messages (
  message_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(25),
  reason ENUM('QUESTION','ORDER','SIZING','TEAM_QUOTE','OTHER') NOT NULL DEFAULT 'OTHER',
  order_number VARCHAR(30),
  message TEXT NOT NULL,
  privacy_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  status ENUM('NEW','IN_PROGRESS','ANSWERED','CLOSED') NOT NULL DEFAULT 'NEW',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_contact_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  INDEX idx_contact_status_date (status, created_at)
) ENGINE=InnoDB;

