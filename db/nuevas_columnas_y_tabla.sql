USE aw_practica;

-- 1. Añadir columna imagen en la tabla usuarios (siguiendo el mismo tipo que cursos.imagen)
ALTER TABLE usuarios
    ADD COLUMN imagen VARCHAR(255) NULL AFTER activo;

-- 2. Añadir columna imagen en la tabla aulas
ALTER TABLE aulas
    ADD COLUMN imagen VARCHAR(255) NULL AFTER equipamiento;

-- 3. Crear tabla para las consultas del formulario "Contacta con nosotros"
CREATE TABLE IF NOT EXISTS consultas_contacto (
    id_consulta      INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre           VARCHAR(100) NOT NULL,
    email            VARCHAR(150) NOT NULL,
    telefono         VARCHAR(20) NULL,
    motivo_contacto  VARCHAR(100) NOT NULL,
    asunto           VARCHAR(150) NOT NULL,
    mensaje          TEXT NOT NULL,
    fecha_envio      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_consultas_contacto PRIMARY KEY (id_consulta)
) ENGINE=InnoDB;