USE aw_practica;
SET NAMES utf8mb4;
START TRANSACTION;

-- 1. Actualizar imágenes de aulas (id_aula 1..8 -> aula01.png .. aula08.png)
UPDATE aulas SET imagen = 'img/aulas/aula01.png' WHERE id_aula = 1;
UPDATE aulas SET imagen = 'img/aulas/aula02.png' WHERE id_aula = 2;
UPDATE aulas SET imagen = 'img/aulas/aula03.png' WHERE id_aula = 3;
UPDATE aulas SET imagen = 'img/aulas/aula04.png' WHERE id_aula = 4;
UPDATE aulas SET imagen = 'img/aulas/aula05.png' WHERE id_aula = 5;
UPDATE aulas SET imagen = 'img/aulas/aula06.png' WHERE id_aula = 6;
UPDATE aulas SET imagen = 'img/aulas/aula07.png' WHERE id_aula = 7;
UPDATE aulas SET imagen = 'img/aulas/aula08.png' WHERE id_aula = 8;

-- 2. Actualizar imágenes de USUARIOS
-- Administradores (id_usuario 1..2)
UPDATE usuarios SET imagen = '' WHERE id_usuario = 1;
UPDATE usuarios SET imagen = '' WHERE id_usuario = 2;

-- Alumnos (id_usuario 101..112 -> alumno01.png .. alumno12.png)
UPDATE usuarios SET imagen = 'img/usuarios/alumno01.png' WHERE id_usuario = 101;
UPDATE usuarios SET imagen = 'img/usuarios/alumno02.png' WHERE id_usuario = 102;
UPDATE usuarios SET imagen = 'img/usuarios/alumno03.png' WHERE id_usuario = 103;
UPDATE usuarios SET imagen = 'img/usuarios/alumno04.png' WHERE id_usuario = 104;
UPDATE usuarios SET imagen = 'img/usuarios/alumno05.png' WHERE id_usuario = 105;
UPDATE usuarios SET imagen = 'img/usuarios/alumno06.png' WHERE id_usuario = 106;
UPDATE usuarios SET imagen = 'img/usuarios/alumno07.png' WHERE id_usuario = 107;
UPDATE usuarios SET imagen = 'img/usuarios/alumno08.png' WHERE id_usuario = 108;
UPDATE usuarios SET imagen = 'img/usuarios/alumno09.png' WHERE id_usuario = 109;
UPDATE usuarios SET imagen = 'img/usuarios/alumno10.png' WHERE id_usuario = 110;
UPDATE usuarios SET imagen = 'img/usuarios/alumno11.png' WHERE id_usuario = 111;
UPDATE usuarios SET imagen = 'img/usuarios/alumno12.png' WHERE id_usuario = 112;

COMMIT;