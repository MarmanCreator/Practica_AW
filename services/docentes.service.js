//Es la única que "habla SQL" con la base de datos. No sabe nada de peticiones HTTP ni de navegadores; 
// solo ejecuta la consulta usando db/mariadb.js y devuelve las filas.

//A diferencia de cursos, aquí no necesitamos ningún JOIN porque toda la información del docente está 
// en su propia tabla. Solo filtramos con WHERE activo = TRUE para no mostrar docentes dados de baja.

import { readdirSync } from 'node:fs';
import { query } from '../db/mariadb.js';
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

// Consulta todos los docentes activos ordenados por su ID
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

// Inserta un docente activo y convierte el correo duplicado en un error de conflicto.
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

// Actualiza solo los campos recibidos y evita modificar docentes ya desactivados.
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

// Realiza una baja lógica para mantener intactos cursos y referencias históricas.
export async function desactivarDocente(idDocente) {
    const resultado = await query(
        'UPDATE docentes SET activo = 0 WHERE id_docente = ? AND activo = 1',
        [idDocente]
    );

    return Number(resultado.affectedRows) > 0;
}

// Adjunta el estado HTTP a errores de dominio generados en este servicio.
function crearErrorDocente(mensaje, statusCode) {
    const error = new Error(mensaje);
    error.statusCode = statusCode;
    return error;
}