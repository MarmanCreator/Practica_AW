/*Comprobar que el usuario existe, está activo y tiene rol 'alumno'.

Bloquear la fila del curso con FOR UPDATE (así ningún otro alumno puede leer ni modificar sus plazas hasta que terminemos) y comprobar que está 'activo'.

Comprobar si ya existe una matrícula para (id_usuario, id_curso):

Si existe y está 'activa' → error 409 (ya matriculado).

Contar cuántas matrículas 'activa' tiene ese curso. Si ocupadas >= plazas → error 409 (sin plazas).

Si existía 'cancelada' → reactivarla con UPDATE actualizando fecha_matricula = CURRENT_TIMESTAMP.

Si no existía → crearla con INSERT.*/

import { getConnection } from '../db/mariadb.js';

// Función auxiliar para lanzar errores con código HTTP (igual que hace auth.routes.js)
function crearError(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

export async function matricularAlumno(idUsuario, idCurso) {
    const cursoId = Number(idCurso);
    if (!Number.isInteger(cursoId) || cursoId <= 0) {
        throw crearError(400, 'El identificador del curso no es válido.');
    }

    let conn;
    try {
        conn = await getConnection();
        await conn.beginTransaction();

        // 1. Verificar que el usuario existe, está activo y es alumno
        const usuarios = await conn.query(
            'SELECT id_usuario, rol, activo FROM usuarios WHERE id_usuario = ?',
            [idUsuario]
        );
        const usuario = usuarios[0];
        if (!usuario || !usuario.activo || usuario.rol !== 'alumno') {
            throw crearError(403, 'Solo un alumno activo puede matricularse.');
        }

        // 2. Bloquear la fila del curso (FOR UPDATE) para evitar sobreocupación simultánea
        const cursos = await conn.query(
            'SELECT id_curso, nombre, plazas, estado FROM cursos WHERE id_curso = ? FOR UPDATE',
            [cursoId]
        );
        const curso = cursos[0];
        if (!curso) {
            throw crearError(404, 'El curso indicado no existe.');
        }
        if (curso.estado !== 'activo') {
            throw crearError(409, 'No es posible matricularse en un curso inactivo.');
        }

        // 3. Comprobar si ya existe una matrícula previa (activa o cancelada)
        const existentes = await conn.query(
            'SELECT id_matricula, estado FROM matriculas WHERE id_usuario = ? AND id_curso = ? FOR UPDATE',
            [idUsuario, cursoId]
        );
        const matriculaPrevia = existentes[0];

        if (matriculaPrevia && matriculaPrevia.estado === 'activa') {
            throw crearError(409, 'Ya tienes una matrícula activa en este curso.');
        }

        // 4. Contar SOLO las matrículas activas para comprobar plazas libres
        // Nota: el driver mariadb devuelve COUNT(*) como BigInt, por eso usamos Number()
        const conteo = await conn.query(
            "SELECT COUNT(*) AS ocupadas FROM matriculas WHERE id_curso = ? AND estado = 'activa'",
            [cursoId]
        );
        const plazasOcupadas = Number(conteo[0].ocupadas);

        if (plazasOcupadas >= Number(curso.plazas)) {
            throw crearError(409, 'No quedan plazas disponibles en este curso.');
        }

        // 5. Reactivar con UPDATE si estaba cancelada, o crear con INSERT si es nueva
        let idMatricula;
        let reactivada = false;

        if (matriculaPrevia) {
            await conn.query(
                "UPDATE matriculas SET estado = 'activa', fecha_matricula = CURRENT_TIMESTAMP WHERE id_matricula = ?",
                [matriculaPrevia.id_matricula]
            );
            idMatricula = matriculaPrevia.id_matricula;
            reactivada = true;
        } else {
            const resultado = await conn.query(
                "INSERT INTO matriculas (id_usuario, id_curso, estado) VALUES (?, ?, 'activa')",
                [idUsuario, cursoId]
            );
            idMatricula = Number(resultado.insertId);
        }

        // Confirmamos todos los cambios y liberamos el bloqueo
        await conn.commit();

        return {
            id_matricula: idMatricula,
            id_curso: cursoId,
            estado: 'activa',
            reactivada
        };
    } catch (error) {
        // Si algo falla en cualquier paso, deshacemos la transacción
        if (conn) await conn.rollback();
        throw error;
    } finally {
        if (conn) conn.release();
    }
}