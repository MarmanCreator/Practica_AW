import { readdirSync } from 'node:fs';
import { query } from '../db/mariadb.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directorioImagenesUsuarios = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '..',
    'public',
    'img',
    'usuarios'
);
export const IMAGENES_USUARIOS = readdirSync(directorioImagenesUsuarios, { withFileTypes: true })
    .filter(archivo => archivo.isFile() && /\.(png|jpe?g|webp|gif)$/i.test(archivo.name))
    .map(archivo => `img/usuarios/${archivo.name}`)
    .sort();

// Recupera los campos administrativos de todas las cuentas.
export async function listarUsuarios() {
    return await query(`
        SELECT id_usuario, nombre, email, rol, fecha_registro, activo, imagen
        FROM usuarios
        ORDER BY id_usuario
    `);
}

// Busca una cuenta por su clave primaria y devuelve null si no existe.
export async function obtenerUsuarioPorId(idUsuario) {
    const usuarios = await query(`
        SELECT id_usuario, nombre, email, rol, fecha_registro, activo, imagen
        FROM usuarios
        WHERE id_usuario = ?
        LIMIT 1
    `, [idUsuario]);

    return usuarios[0] || null;
}

// Cambia el estado de una cuenta sin eliminar sus datos asociados.
export async function cambiarEstadoUsuario(idUsuario, activo) {
    const usuarios = await query(
        'SELECT activo FROM usuarios WHERE id_usuario = ? LIMIT 1',
        [idUsuario]
    );
    if (usuarios.length === 0) return false;

    if (Number(usuarios[0].activo) !== activo) {
        await query(
            'UPDATE usuarios SET activo = ? WHERE id_usuario = ?',
            [activo, idUsuario]
        );
    }

    return true;
}

// Actualiza los datos permitidos de una cuenta activa, controlando correos duplicados.
export async function modificarUsuario(idUsuario, cambios) {
    const usuarios = await query(
        `SELECT nombre, email, imagen
        FROM usuarios
        WHERE id_usuario = ? AND activo = 1
        LIMIT 1`,
        [idUsuario]
    );
    if (usuarios.length === 0) return null;

    const usuarioActual = usuarios[0];
    const nombre = cambios.nombre || usuarioActual.nombre;
    const email = cambios.email || usuarioActual.email;
    const imagen = Object.prototype.hasOwnProperty.call(cambios, 'imagen')
        ? cambios.imagen
        : usuarioActual.imagen;

    try {
        await query(
            `UPDATE usuarios
            SET nombre = ?, email = ?, imagen = ?
            WHERE id_usuario = ? AND activo = 1`,
            [nombre, email, imagen, idUsuario]
        );
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            const duplicado = new Error('Ese correo electrónico ya está registrado.');
            duplicado.statusCode = 409;
            throw duplicado;
        }
        throw error;
    }

    return { id_usuario: Number(idUsuario), nombre, email, imagen };
}
