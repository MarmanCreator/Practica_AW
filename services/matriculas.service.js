
import { getConnection, query } from '../db/mariadb.js'; 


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

        const usuarios = await conn.query(
            'SELECT id_usuario, rol, activo FROM usuarios WHERE id_usuario = ?',
            [idUsuario]
        );
        const usuario = usuarios[0];
        if (!usuario || !usuario.activo || usuario.rol !== 'alumno') {
            throw crearError(403, 'Solo un alumno activo puede matricularse.');
        }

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

        const existentes = await conn.query(
            'SELECT id_matricula, estado FROM matriculas WHERE id_usuario = ? AND id_curso = ? FOR UPDATE',
            [idUsuario, cursoId]
        );
        const matriculaPrevia = existentes[0];

        if (matriculaPrevia && matriculaPrevia.estado === 'activa') {
            throw crearError(409, 'Ya tienes una matrícula activa en este curso.');
        }

        const conteo = await conn.query(
            "SELECT COUNT(*) AS ocupadas FROM matriculas WHERE id_curso = ? AND estado = 'activa'",
            [cursoId]
        );
        const plazasOcupadas = Number(conteo[0].ocupadas);

        if (plazasOcupadas >= Number(curso.plazas)) {
            throw crearError(409, 'No quedan plazas disponibles en este curso.');
        }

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

        await conn.commit();

        return {
            id_matricula: idMatricula,
            id_curso: cursoId,
            estado: 'activa',
            reactivada
        };
    } catch (error) {
        if (conn) await conn.rollback();
        throw error;
    } finally {
        if (conn) conn.release();
    }
}

export async function listarMatriculasPorUsuario(idUsuario) {

    const usuarioId = Number(idUsuario);
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) { 
        throw crearError(400, 'El identificador de usuario no es válido.');
    }

    const sql = `
        SELECT
            m.id_matricula,
            m.id_usuario,
            m.id_curso,
            m.fecha_matricula,
            m.estado,
            c.nombre AS curso_nombre,
            c.descripcion,
            c.horario,
            c.fecha_inicio,
            c.fecha_fin,
            c.estado AS curso_estado
        FROM matriculas m
        INNER JOIN cursos c ON m.id_curso = c.id_curso
        WHERE m.id_usuario = ?
        ORDER BY m.fecha_matricula DESC, m.id_matricula DESC
    `;

    return await query(sql, [usuarioId]);
}

export async function listarMatriculasAdmin() {
    return await query(`
        SELECT
            m.id_matricula,
            m.id_usuario,
            u.nombre AS usuario_nombre,
            m.id_curso,
            c.nombre AS curso_nombre,
            m.fecha_matricula,
            m.estado
        FROM matriculas AS m
        INNER JOIN usuarios AS u ON u.id_usuario = m.id_usuario
        INNER JOIN cursos AS c ON c.id_curso = m.id_curso
        ORDER BY m.fecha_matricula DESC, m.id_matricula DESC
    `);
}

export async function obtenerMatriculaPorId(idMatricula, idUsuario = null) {
    const matriculaId = Number(idMatricula);
    if (!Number.isInteger(matriculaId) || matriculaId <= 0) {
        throw crearError(400, 'El identificador de la matrícula no es válido.');
    }

    const filtroPropietario = idUsuario === null ? '' : 'AND m.id_usuario = ?';
    const parametros = idUsuario === null
        ? [matriculaId]
        : [matriculaId, idUsuario];
    const filas = await query(`
        SELECT
            m.id_matricula,
            m.id_usuario,
            u.nombre AS usuario_nombre,
            m.id_curso,
            c.nombre AS curso_nombre,
            c.descripcion,
            c.horario,
            c.fecha_inicio,
            c.fecha_fin,
            c.estado AS curso_estado,
            m.fecha_matricula,
            m.estado
        FROM matriculas AS m
        INNER JOIN usuarios AS u ON u.id_usuario = m.id_usuario
        INNER JOIN cursos AS c ON c.id_curso = m.id_curso
        WHERE m.id_matricula = ? ${filtroPropietario}
        LIMIT 1
    `, parametros);

    return filas[0] || null;
}


export async function cambiarEstadoMatricula(idUsuario, idMatricula, nuevoEstado) {
    const matriculaId = Number(idMatricula);
    if (!Number.isInteger(matriculaId) || matriculaId <= 0) {
        throw crearError(400, 'El identificador de la matrícula no es válido.');
    }

    if (nuevoEstado !== 'cancelada' && nuevoEstado !== 'activa') {
        throw crearError(400, 'El estado solicitado no es válido.');
    }

    let conn;
    try {
        conn = await getConnection();
        await conn.beginTransaction();

        const filas = await conn.query(
            'SELECT id_matricula, id_usuario, id_curso, estado FROM matriculas WHERE id_matricula = ? FOR UPDATE',
            [matriculaId]
        );
        const matricula = filas[0];
        if (!matricula) {
            throw crearError(404, 'La matrícula indicada no existe.');
        }

        if (Number(matricula.id_usuario) !== Number(idUsuario)) {
            throw crearError(403, 'No tienes permiso para modificar esta matrícula.');
        }

        if (matricula.estado === nuevoEstado) {
            throw crearError(409, `La matrícula ya se encuentra en estado ${nuevoEstado}.`);
        }

        if (nuevoEstado === 'activa') {
            const cursos = await conn.query(
                'SELECT id_curso, plazas, estado FROM cursos WHERE id_curso = ? FOR UPDATE',
                [matricula.id_curso]
            );
            const curso = cursos[0];
            if (!curso || curso.estado !== 'activo') {
                throw crearError(409, 'No es posible reactivar la matrícula en un curso inactivo.');
            }

            const conteo = await conn.query(
                "SELECT COUNT(*) AS ocupadas FROM matriculas WHERE id_curso = ? AND estado = 'activa'",
                [matricula.id_curso]
            );
            const plazasOcupadas = Number(conteo[0].ocupadas);

            if (plazasOcupadas >= Number(curso.plazas)) {
                throw crearError(409, 'No quedan plazas disponibles para reactivar esta matrícula.');
            }

            await conn.query(
                "UPDATE matriculas SET estado = 'activa', fecha_matricula = CURRENT_TIMESTAMP WHERE id_matricula = ?",
                [matriculaId]
            );
        } else {
            await conn.query(
                "UPDATE matriculas SET estado = 'cancelada' WHERE id_matricula = ?",
                [matriculaId]
            );
        }

        await conn.commit();

        return {
            id_matricula: matriculaId,
            estado: nuevoEstado
        };
    } catch (error) {
        if (conn) await conn.rollback();
        throw error;
    } finally {
        if (conn) conn.release();
    }
}




export async function obtenerReferenciasMatriculaAdmin() {
    const alumnos = await query(
        `SELECT id_usuario, nombre, email
         FROM usuarios
         WHERE rol = 'alumno' AND activo = 1
         ORDER BY nombre ASC`
    );

    const cursosConPlazas = await query(

        `SELECT
            c.id_curso,
            c.nombre,
            c.plazas,
            COUNT(m.id_matricula) AS ocupadas,
            (c.plazas - COUNT(m.id_matricula)) AS plazas_libres
         FROM cursos c
         LEFT JOIN matriculas m
            ON c.id_curso = m.id_curso AND m.estado = 'activa'
         WHERE c.estado = 'activo'
         GROUP BY c.id_curso, c.nombre, c.plazas
         HAVING (c.plazas - COUNT(m.id_matricula)) > 0
         ORDER BY c.nombre ASC`
    );

    return {
        alumnos,
        cursos: cursosConPlazas.map(curso => ({
            id_curso: curso.id_curso,
            nombre: curso.nombre,
            plazas: Number(curso.plazas),
            ocupadas: Number(curso.ocupadas),
            plazas_libres: Number(curso.plazas_libres)
        }))
    };
}


export async function obtenerMatriculasActivasAdmin() {
    return await query(
        `SELECT
            m.id_matricula,
            m.id_usuario,
            m.id_curso,
            m.fecha_matricula,
            u.nombre AS usuario_nombre,
            c.nombre AS curso_nombre
         FROM matriculas m
         INNER JOIN usuarios u ON m.id_usuario = u.id_usuario
         INNER JOIN cursos c ON m.id_curso = c.id_curso
         WHERE m.estado = 'activa'
         ORDER BY m.id_matricula DESC`
    );
}

export async function cancelarMatriculaAdmin(idMatricula) {
    const matriculaId = Number(idMatricula);
    if (!Number.isInteger(matriculaId) || matriculaId <= 0) {
        throw crearError(400, 'El identificador de la matrícula no es válido.');
    }

    let conn;
    try {
        conn = await getConnection();
        await conn.beginTransaction();

        const filas = await conn.query(
            'SELECT id_matricula, estado FROM matriculas WHERE id_matricula = ? FOR UPDATE',
            [matriculaId]
        );
        const matricula = filas[0];

        if (!matricula) {
            throw crearError(404, 'No existe ninguna matrícula con ese ID.');
        }

        if (matricula.estado !== 'activa') {
            throw crearError(409, 'La matrícula ya se encuentra cancelada.');
        }

        await conn.query(
            "UPDATE matriculas SET estado = 'cancelada' WHERE id_matricula = ?",
            [matriculaId]
        );

        await conn.commit();

        return {
            id_matricula: matriculaId,
            estado: 'cancelada'
        };
    } catch (error) {
        if (conn) await conn.rollback();
        throw error;
    } finally {
        if (conn) conn.release();
    }
}

