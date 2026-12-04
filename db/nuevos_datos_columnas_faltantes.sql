USE aw_practica;
SET NAMES utf8mb4;
START TRANSACTION;

-- 1. Actualizar imágenes de AULAS (id_aula 1..8 -> Aula01.png .. Aula08.png)
UPDATE aulas SET imagen = 'img/aulas/Aula01.png' WHERE id_aula = 1;
UPDATE aulas SET imagen = 'img/aulas/Aula02.png' WHERE id_aula = 2;
UPDATE aulas SET imagen = 'img/aulas/Aula03.png' WHERE id_aula = 3;
UPDATE aulas SET imagen = 'img/aulas/Aula04.png' WHERE id_aula = 4;
UPDATE aulas SET imagen = 'img/aulas/Aula05.png' WHERE id_aula = 5;
UPDATE aulas SET imagen = 'img/aulas/Aula06.png' WHERE id_aula = 6;
UPDATE aulas SET imagen = 'img/aulas/Aula07.png' WHERE id_aula = 7;
UPDATE aulas SET imagen = 'img/aulas/Aula08.png' WHERE id_aula = 8;

-- 2. Actualizar imágenes de USUARIOS
-- Administradores (id_usuario 1..2)
UPDATE usuarios SET imagen = '' WHERE id_usuario = 1;
UPDATE usuarios SET imagen = '' WHERE id_usuario = 2;

-- Alumnos (id_usuario 101..112 -> Alumno01.png .. Alumno12.png)
UPDATE usuarios SET imagen = 'img/usuarios/Alumno01.png' WHERE id_usuario = 101;
UPDATE usuarios SET imagen = 'img/usuarios/Alumno02.png' WHERE id_usuario = 102;
UPDATE usuarios SET imagen = 'img/usuarios/Alumno03.png' WHERE id_usuario = 103;
UPDATE usuarios SET imagen = 'img/usuarios/Alumno04.png' WHERE id_usuario = 104;
UPDATE usuarios SET imagen = 'img/usuarios/Alumno05.png' WHERE id_usuario = 105;
UPDATE usuarios SET imagen = 'img/usuarios/Alumno06.png' WHERE id_usuario = 106;
UPDATE usuarios SET imagen = 'img/usuarios/Alumno07.png' WHERE id_usuario = 107;
UPDATE usuarios SET imagen = 'img/usuarios/Alumno08.png' WHERE id_usuario = 108;
UPDATE usuarios SET imagen = 'img/usuarios/Alumno09.png' WHERE id_usuario = 109;
UPDATE usuarios SET imagen = 'img/usuarios/Alumno10.png' WHERE id_usuario = 110;
UPDATE usuarios SET imagen = 'img/usuarios/Alumno11.png' WHERE id_usuario = 111;
UPDATE usuarios SET imagen = 'img/usuarios/Alumno12.png' WHERE id_usuario = 112;

COMMIT;