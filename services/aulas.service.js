import { readdirSync } from 'node:fs';
import { getConnection, query } from '../db/mariadb.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directorioImagenesAulas = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '..',
    'public',
    'img',
    'aulas'
);
export const IMAGENES_AULAS = readdirSync(directorioImagenesAulas, { withFileTypes: true })
    .filter(archivo => archivo.isFile() && /\.(png|jpe?g|webp|gif)$/i.test(archivo.name))
    .map(archivo => `img/aulas/${archivo.name}`)
    .sort();

// Devuelve las aulas activas en el orden estable de su identificador.
export async function listarAulas() {
    const sql = `
        SELECT id_aula, nombre, edificio, planta, capacidad, equipamiento, imagen
        FROM aulas
        WHERE estado = 'activa'
        ORDER BY id_aula
    `;
    return await query(sql);
}

// Inserta un aula nueva en estado activo con los campos previamente validados.
export async function crearAula(aula) {
    const resultado = await query(`
        INSERT INTO aulas (
            nombre, edificio, planta, capacidad, equipamiento, imagen, estado
        )
        VALUES (?, ?, ?, ?, ?, ?, 'activa')
    `, [
        aula.nombre,
        aula.edificio,
        aula.planta,
        aula.capacidad,
        aula.equipamiento,
        aula.imagen
    ]);

    return { id_aula: Number(resultado.insertId) };
}

// Actualiza solo los campos proporcionados y limita el cambio a aulas activas.
export async function modificarAula(idAula, cambios) {
    let conn;
    try {
        conn = await getConnection();
        await conn.beginTransaction();

        const aulas = await conn.query(
            "SELECT id_aula FROM aulas WHERE id_aula = ? AND estado = 'activa' LIMIT 1 FOR UPDATE",
            [idAula]
        );
        if (aulas.length === 0) {
            await conn.rollback();
            return false;
        }

        if (Object.prototype.hasOwnProperty.call(cambios, 'capacidad')) {
            const cursos = await conn.query(
                'SELECT MAX(plazas) AS plazas_maximas FROM cursos WHERE id_aula = ?',
                [idAula]
            );
            const plazasMaximas = cursos[0].plazas_maximas;
            if (plazasMaximas !== null && Number(cambios.capacidad) < Number(plazasMaximas)) {
                throw crearErrorAula(
                    `La capacidad del aula no puede ser inferior a las ${plazasMaximas} plazas del curso con mayor aforo.`,
                    409
                );
            }
        }

        const camposActualizables = [
            'nombre',
            'edificio',
            'planta',
            'capacidad',
            'equipamiento',
            'imagen'
        ];
        const campos = camposActualizables.filter(campo =>
            Object.prototype.hasOwnProperty.call(cambios, campo)
        );
        const asignaciones = campos.map(campo => `${campo} = ?`);
        const valores = campos.map(campo => cambios[campo]);

        await conn.query(
            `UPDATE aulas SET ${asignaciones.join(', ')}
            WHERE id_aula = ? AND estado = 'activa'`,
            [...valores, idAula]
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

// Impide dar de baja aulas asociadas a cursos y conserva el registro histórico.
export async function desactivarAula(idAula) {
    let conn;
    try {
        conn = await getConnection();
        await conn.beginTransaction();

        const aulas = await conn.query(
            "SELECT id_aula FROM aulas WHERE id_aula = ? AND estado = 'activa' LIMIT 1 FOR UPDATE",
            [idAula]
        );
        if (aulas.length === 0) {
            await conn.rollback();
            return false;
        }

        const cursos = await conn.query(
            'SELECT id_curso FROM cursos WHERE id_aula = ? LIMIT 1',
            [idAula]
        );
        if (cursos.length > 0) {
            throw crearErrorAula(
                'No se puede dar de baja el aula porque está asociada a uno o más cursos.',
                409
            );
        }

        await conn.query(
            "UPDATE aulas SET estado = 'inactiva' WHERE id_aula = ? AND estado = 'activa'",
            [idAula]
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

function crearErrorAula(mensaje, statusCode) {
    const error = new Error(mensaje);
    error.statusCode = statusCode;
    return error;
}
