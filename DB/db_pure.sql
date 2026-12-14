-- ==========================================================
-- BASE DE DATOS: PURE E-COMMERCE
-- Motor: MySQL 8+
-- ==========================================================

CREATE DATABASE IF NOT EXISTS pure_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE pure_db;

-- ==========================================================
-- 1. SEGURIDAD Y USUARIOS
-- ==========================================================

CREATE TABLE roles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(150)
) ENGINE=InnoDB;

CREATE TABLE usuarios (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rol_id BIGINT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    telefono VARCHAR(20),
    direccion VARCHAR(255),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_usuarios_rol FOREIGN KEY (rol_id) REFERENCES roles(id)
) ENGINE=InnoDB;

-- ==========================================================
-- 2. CATÁLOGOS DE PRODUCTOS
-- ==========================================================

CREATE TABLE genero (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE -- Ej: Hombre, Mujer, Maternidad, Unisex
) ENGINE=InnoDB;

CREATE TABLE categorias_prendas (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE, -- Ej: Clínico, Quirúrgico, Hospitalidad, Ejecutivo
    descripcion VARCHAR(255)
) ENGINE=InnoDB;

CREATE TABLE tipos_prendas (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE -- Ej: Filipina, Pantalón, Chaleco, Chamarra, Saco, Cubrepolvos
) ENGINE=InnoDB;

CREATE TABLE materiales (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE, -- Ej: Poliéster Stretch, Algodón, Antifluido
    composicion VARCHAR(150)
) ENGINE=InnoDB;

CREATE TABLE colores (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE,
    codigo_hex VARCHAR(7) -- Ej: #1B365D
) ENGINE=InnoDB;

CREATE TABLE sizes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(20) NOT NULL UNIQUE -- Ej: XS, S, M, L, XL, XXL
) ENGINE=InnoDB;

-- ==========================================================
-- 3. PRODUCTOS
-- ==========================================================

CREATE TABLE productos (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sku VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(10, 2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    imagen_url VARCHAR(255),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    genero_id BIGINT NOT NULL,
    categoria_id BIGINT NOT NULL,
    tipo_prenda_id BIGINT NOT NULL,
    material_id BIGINT NOT NULL,
    color_id BIGINT NOT NULL,
    size_id BIGINT NOT NULL,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_productos_genero FOREIGN KEY (genero_id) REFERENCES genero(id),
    CONSTRAINT fk_productos_categoria FOREIGN KEY (categoria_id) REFERENCES categorias_prendas(id),
    CONSTRAINT fk_productos_tipo FOREIGN KEY (tipo_prenda_id) REFERENCES tipos_prendas(id),
    CONSTRAINT fk_productos_material FOREIGN KEY (material_id) REFERENCES materiales(id),
    CONSTRAINT fk_productos_color FOREIGN KEY (color_id) REFERENCES colores(id),
    CONSTRAINT fk_productos_size FOREIGN KEY (size_id) REFERENCES sizes(id)
) ENGINE=InnoDB;

-- ==========================================================
-- 4. CARRITO, PEDIDOS, PAGOS Y COMPRAS
-- ==========================================================

CREATE TABLE carrito (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    producto_id BIGINT NOT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    fecha_agregado TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_carrito_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    CONSTRAINT fk_carrito_producto FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE,
    CONSTRAINT uq_carrito_usuario_producto UNIQUE (usuario_id, producto_id)
) ENGINE=InnoDB;

CREATE TABLE pedidos (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    total DECIMAL(10, 2) NOT NULL,
    estado VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE', -- PENDIENTE, PAGADO, ENVIADO, ENTREGADO, CANCELADO
    direccion_envio VARCHAR(255) NOT NULL,
    fecha_pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pedidos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;

CREATE TABLE pagos (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    pedido_id BIGINT NOT NULL,
    metodo_pago VARCHAR(50) NOT NULL, -- TARJETA, TRANSFERENCIA, PAYPAL, EFECTIVO
    monto DECIMAL(10, 2) NOT NULL,
    estado_pago VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE', -- PENDIENTE, COMPLETADO, FALLIDO, REEMBOLSADO
    referencia_transaccion VARCHAR(100),
    fecha_pago TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pagos_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
) ENGINE=InnoDB;

CREATE TABLE compras (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    pedido_id BIGINT NOT NULL,
    producto_id BIGINT NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    CONSTRAINT fk_compras_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
    CONSTRAINT fk_compras_producto FOREIGN KEY (producto_id) REFERENCES productos(id)
) ENGINE=InnoDB;