

import { readdirSync } from 'node:fs';
import { getConnection, query } from '../db/mariadb.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directorioImagenesDocentes = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '..',
    'public',
    'img',
    'docentes'
);
export const IMAGENES_DOCENTES = readdirSync(directorioImagenesDocentes, { withFileTypes: true })
    .filter(archivo => archivo.isFile() && /\.(png|jpe?g|webp|gif)$/i.test(archivo.name))
    .map(archivo => `img/docentes/${archivo.name}`)
    .sort();

export async function listarDocentes() {
    const sql = `
        SELECT
            id_docente,
            nombre,
            email,
            especialidad,
            telefono,
            foto,
            activo
        FROM docentes
        WHERE activo = TRUE
        ORDER BY id_docente
    `;
    return await query(sql);
}

export async function crearDocente(docente) {
    try {
        const resultado = await query(`
            INSERT INTO docentes (
                nombre, email, especialidad, telefono, foto, activo
            )
            VALUES (?, ?, ?, ?, ?, 1)
        `, [
            docente.nombre,
            docente.email,
            docente.especialidad,
            docente.telefono,
            docente.foto
        ]);

        return { id_docente: Number(resultado.insertId) };
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            throw crearErrorDocente('Ya existe un docente con ese correo electrónico.', 409);
        }
        throw error;
    }
}

export async function modificarDocente(idDocente, cambios) {
    const docentes = await query(
        'SELECT id_docente FROM docentes WHERE id_docente = ? AND activo = 1 LIMIT 1',
        [idDocente]
    );
    if (docentes.length === 0) return false;

    const camposActualizables = ['nombre', 'email', 'especialidad', 'telefono', 'foto'];
    const campos = camposActualizables.filter(campo =>
        Object.prototype.hasOwnProperty.call(cambios, campo)
    );
    const asignaciones = campos.map(campo => `${campo} = ?`);
    const valores = campos.map(campo => cambios[campo]);

    try {
        await query(
            `UPDATE docentes SET ${asignaciones.join(', ')}
            WHERE id_docente = ? AND activo = 1`,
            [...valores, idDocente]
        );
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            throw crearErrorDocente('Ya existe un docente con ese correo electrónico.', 409);
        }
        throw error;
    }

    return true;
}

export async function desactivarDocente(idDocente) {
    let conn;
    try {
        conn = await getConnection();
        await conn.beginTransaction();

        const docentes = await conn.query(
            'SELECT id_docente FROM docentes WHERE id_docente = ? AND activo = 1 LIMIT 1 FOR UPDATE',
            [idDocente]
        );
        if (docentes.length === 0) {
            await conn.rollback();
            return false;
        }

        const cursos = await conn.query(
            'SELECT id_curso FROM cursos WHERE id_docente = ? LIMIT 1',
            [idDocente]
        );
        if (cursos.length > 0) {
            throw crearErrorDocente(
                'No se puede dar de baja al docente porque está asociado a uno o más cursos.',
                409
            );
        }

        await conn.query(
            'UPDATE docentes SET activo = 0 WHERE id_docente = ? AND activo = 1',
            [idDocente]
        );

        await conn.commit();
        return true;
    } catch (error) {
        if (conn) await conn.rollback();
        throw error;
    } finally {
        if (conn) conn.release();
    }
}

function crearErrorDocente(mensaje, statusCode) {
    const error = new Error(mensaje);
    error.statusCode = statusCode;
    return error;
}