/*Comprobar que el usuario existe, está activo y tiene rol 'alumno'.
Bloquear la fila del curso con FOR UPDATE (así ningún otro alumno puede leer ni modificar sus plazas hasta que terminemos) y comprobar que está 'activo'.
Comprobar si ya existe una matrícula para (id_usuario, id_curso):
Si existe y está 'activa' → error 409 (ya matriculado).
Contar cuántas matrículas 'activa' tiene ese curso. Si ocupadas >= plazas → error 409 (sin plazas).
Si existía 'cancelada' → reactivarla con UPDATE actualizando fecha_matricula = CURRENT_TIMESTAMP.
Si no existía → crearla con INSERT.*/

import { getConnection, query } from '../db/mariadb.js'; //Más recomendado para consultas simples query si tenemos que asegurarnos de tener la conexión 


// Función auxiliar para lanzar errores con código HTTP (igual que hace auth.routes.js)
function crearError(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

// Matricula a un alumno dentro de una transacción que protege el recuento de plazas.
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

// Consulta todas las matrículas (activas y canceladas) del alumno
export async function listarMatriculasPorUsuario(idUsuario) {

    const usuarioId = Number(idUsuario);
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) { //Por si nos da error el usuario
        throw crearError(400, 'El identificador de usuario no es válido.');
    }

    //Acuerdate que aqui no filtramos por activa la matricula porque tenemos que poder activar las que estén desactivadas. 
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

// Lista solo matrículas activas con los datos básicos del alumno, curso y fecha.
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
        WHERE m.estado = 'activa'
        ORDER BY m.fecha_matricula DESC, m.id_matricula DESC
    `);
}

// Devuelve el detalle opcionalmente restringido al propietario indicado.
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


// Cambia el estado de una matrícula del alumno ('cancelada' o 'activa') con control de propiedad y plazas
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

        // 1. Localizar la matrícula y bloquear su fila
        const filas = await conn.query(
            'SELECT id_matricula, id_usuario, id_curso, estado FROM matriculas WHERE id_matricula = ? FOR UPDATE',
            [matriculaId]
        );
        const matricula = filas[0];
        if (!matricula) {
            throw crearError(404, 'La matrícula indicada no existe.');
        }

        // 2. Verificar que pertenece al alumno autenticado
        if (Number(matricula.id_usuario) !== Number(idUsuario)) {
            throw crearError(403, 'No tienes permiso para modificar esta matrícula.');
        }

        if (matricula.estado === nuevoEstado) {
            throw crearError(409, `La matrícula ya se encuentra en estado ${nuevoEstado}.`);
        }

        // 3. Si vamos a reactivar ('activa'), comprobar estado del curso y plazas disponibles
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
            // Cancelar matrícula: pasa a 'cancelada' y libera plaza automáticamente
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



//PARA LA GESTION COMO ADMIN DE LAS MATRICULAS 

// Obtiene alumnos activos y cursos activos con al menos una plaza libre para el alta de admin
export async function obtenerReferenciasMatriculaAdmin() {
    // Consultamos todos los usuarios que sean alumnos y estén activos en la BD
    const alumnos = await query(
        // Seleccionamos solo los campos necesarios 
        `SELECT id_usuario, nombre, email
         FROM usuarios
         WHERE rol = 'alumno' AND activo = 1
         ORDER BY nombre ASC`
    );

    // Consultamos cursos activos cruzándolos con sus matrículas activas para contar plazas ocupadas
    const cursosConPlazas = await query(

        //LEFT JOIN para incluir también cursos activos que aún tengan 0 matrículas activas
        // Agrupamos por columnas no agregadas para que COUNT() funcione por cada curso
        // Filtramos para quedarnos solo con cursos donde quede al menos 1 plaza libre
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

    // Devolvemos un objeto con alumnos y cursos normalizando valores numéricos (por si llegan como BigInt)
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


// Modifica una matrícula existente desde administración (alumno, curso y/o estado) con transacción
export async function modificarMatriculaAdmin(idMatricula, { id_usuario, id_curso, estado } = {}) {
    // Validamos que el ID de la matrícula en la URL sea un entero positivo
    const matriculaId = Number(idMatricula);
    if (!Number.isInteger(matriculaId) || matriculaId <= 0) {
        throw crearError(400, 'El identificador de la matrícula no es válido.');
    }

    let conn;
    try {
        // Abrimos conexión dedicada e iniciamos transacción atómica
        conn = await getConnection();
        await conn.beginTransaction();

        // 1. Buscamos la matrícula actual y bloqueamos su fila para evitar ediciones concurrentes
        const filasMatricula = await conn.query(
            'SELECT id_matricula, id_usuario, id_curso, estado FROM matriculas WHERE id_matricula = ? FOR UPDATE',
            [matriculaId]
        );
        const matriculaActual = filasMatricula[0];
        if (!matriculaActual) {
            throw crearError(404, 'No existe ninguna matrícula con ese ID.');
        }

        // 2. Determinamos los valores finales: si no se envía un campo, conservamos el actual
        const nuevoUsuarioId = (id_usuario !== undefined && id_usuario !== '')
            ? Number(id_usuario)
            : Number(matriculaActual.id_usuario);
        const nuevoCursoId = (id_curso !== undefined && id_curso !== '')
            ? Number(id_curso)
            : Number(matriculaActual.id_curso);
        const nuevoEstado = (estado !== undefined && estado !== '')
            ? String(estado)
            : matriculaActual.estado;

        // Validamos tipos numéricos y estado permitido
        if (!Number.isInteger(nuevoUsuarioId) || nuevoUsuarioId <= 0) {
            throw crearError(400, 'El identificador de usuario no es válido.');
        }
        if (!Number.isInteger(nuevoCursoId) || nuevoCursoId <= 0) {
            throw crearError(400, 'El identificador de curso no es válido.');
        }
        if (nuevoEstado !== 'activa' && nuevoEstado !== 'cancelada') {
            throw crearError(400, 'El estado de la matrícula no es válido.');
        }

        // 3. Comprobamos que el usuario destino exista, esté activo y sea alumno
        const usuarios = await conn.query(
            'SELECT id_usuario, rol, activo FROM usuarios WHERE id_usuario = ?',
            [nuevoUsuarioId]
        );
        const usuario = usuarios[0];
        if (!usuario || !usuario.activo || usuario.rol !== 'alumno') {
            throw crearError(400, 'Solo se puede asignar la matrícula a un alumno activo.');
        }

        // 4. Bloqueamos el curso destino con FOR UPDATE y comprobamos que esté activo
        const cursos = await conn.query(
            'SELECT id_curso, plazas, estado FROM cursos WHERE id_curso = ? FOR UPDATE',
            [nuevoCursoId]
        );
        const curso = cursos[0];
        if (!curso) {
            throw crearError(404, 'El curso seleccionado no existe.');
        }
        if (nuevoEstado === 'activa' && curso.estado !== 'activo') {
            throw crearError(409, 'No se puede mantener o asignar una matrícula activa en un curso inactivo.');
        }

        // 5. Evitamos duplicados: no puede haber otra matrícula activa con el mismo (id_usuario, id_curso)
        if (nuevoEstado === 'activa') {
            const duplicadas = await conn.query(
                `SELECT id_matricula
                 FROM matriculas
                 WHERE id_usuario = ?
                   AND id_curso = ?
                   AND estado = 'activa'
                   AND id_matricula <> ?`,
                [nuevoUsuarioId, nuevoCursoId, matriculaId]
            );
            if (duplicadas.length > 0) {
                throw crearError(409, 'Ese alumno ya tiene una matrícula activa en ese curso.');
            }
        }

        // 6. Si la matrícula quedará 'activa' y cambia de curso o pasa de 'cancelada' a 'activa', verificamos plazas
        const cambiaCurso = nuevoCursoId !== Number(matriculaActual.id_curso);
        const pasaAActiva = nuevoEstado === 'activa' && matriculaActual.estado !== 'activa';

        if (nuevoEstado === 'activa' && (cambiaCurso || pasaAActiva)) {
            // Contamos cuántas matrículas activas tiene ya el curso destino (excluyendo esta misma si ya estaba activa en él)
            const conteo = await conn.query(
                `SELECT COUNT(*) AS ocupadas
                 FROM matriculas
                 WHERE id_curso = ?
                   AND estado = 'activa'
                   AND id_matricula <> ?`,
                [nuevoCursoId, matriculaId]
            );
            const ocupadas = Number(conteo[0].ocupadas);

            // Si el número de plazas ocupadas ya alcanza o supera el total del curso, rechazamos
            if (ocupadas >= Number(curso.plazas)) {
                throw crearError(409, 'No quedan plazas disponibles en el curso seleccionado.');
            }
        }

        // 7. Actualizamos el registro en MariaDB
        await conn.query(
            `UPDATE matriculas
             SET id_usuario = ?, id_curso = ?, estado = ?
             WHERE id_matricula = ?`,
            [nuevoUsuarioId, nuevoCursoId, nuevoEstado, matriculaId]
        );

        // Confirmamos la transacción y liberamos el bloqueo
        await conn.commit();

        return {
            id_matricula: matriculaId,
            id_usuario: nuevoUsuarioId,
            id_curso: nuevoCursoId,
            estado: nuevoEstado
        };
    } catch (error) {
        // Si algo falla, revertimos cualquier cambio parcial
        if (conn) await conn.rollback();
        throw error;
    } finally {
        // Devolvemos siempre la conexión al pool
        if (conn) conn.release();
    }
}

// Obtiene las matrículas, alumnos activos y cursos activos para rellenar los desplegables de modificar
export async function obtenerDatosModificarMatriculaAdmin() {
    // Consultamos todas las matrículas unidas con usuario y curso para mostrar información clara en el <select>
    const matriculas = await query(
        `SELECT
            m.id_matricula,
            m.id_usuario,
            m.id_curso,
            m.estado,
            u.nombre AS usuario_nombre,
            c.nombre AS curso_nombre
         FROM matriculas m
         INNER JOIN usuarios u ON m.id_usuario = u.id_usuario
         INNER JOIN cursos c ON m.id_curso = c.id_curso
         ORDER BY m.id_matricula DESC`
    );

    // Consultamos los usuarios activos con rol alumno para el desplegable de usuario nuevo
    const alumnos = await query(
        `SELECT id_usuario, nombre
         FROM usuarios
         WHERE rol = 'alumno' AND activo = 1
         ORDER BY nombre ASC`
    );

    // Consultamos los cursos activos para el desplegable de curso nuevo
    const cursos = await query(
        `SELECT id_curso, nombre
         FROM cursos
         WHERE estado = 'activo'
         ORDER BY nombre ASC`
    );

    return {
        matriculas,
        alumnos,
        cursos
    };
}

// Obtiene todas las matrículas activas con datos de alumno y curso para el desplegable de eliminar/cancelar
export async function obtenerMatriculasActivasAdmin() {
    // Consultamos solo matrículas en estado 'activa' unidas con usuarios y cursos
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

// Cancela (desactiva) una matrícula activa desde administración dentro de una transacción
export async function cancelarMatriculaAdmin(idMatricula) {
    // Validamos que el ID recibido sea un número entero positivo
    const matriculaId = Number(idMatricula);
    if (!Number.isInteger(matriculaId) || matriculaId <= 0) {
        throw crearError(400, 'El identificador de la matrícula no es válido.');
    }

    let conn;
    try {
        // Pedimos una conexión dedicada e iniciamos la transacción
        conn = await getConnection();
        await conn.beginTransaction();

        // 1. Buscamos la matrícula y bloqueamos su fila con FOR UPDATE para evitar conflictos concurrentes
        const filas = await conn.query(
            'SELECT id_matricula, estado FROM matriculas WHERE id_matricula = ? FOR UPDATE',
            [matriculaId]
        );
        const matricula = filas[0];

        // Si no existe esa fila en la tabla matriculas, devolvemos 404
        if (!matricula) {
            throw crearError(404, 'No existe ninguna matrícula con ese ID.');
        }

        // Comprobamos que esté activa; si ya está cancelada, devolvemos 409
        if (matricula.estado !== 'activa') {
            throw crearError(409, 'La matrícula ya se encuentra cancelada.');
        }

        // 2. Actualizamos el estado a 'cancelada' (esto libera automáticamente la plaza en el cómputo de activas)
        await conn.query(
            "UPDATE matriculas SET estado = 'cancelada' WHERE id_matricula = ?",
            [matriculaId]
        );

        // Confirmamos la transacción y liberamos el bloqueo de fila
        await conn.commit();

        return {
            id_matricula: matriculaId,
            estado: 'cancelada'
        };
    } catch (error) {
        // Si ocurre cualquier error, deshacemos la transacción
        if (conn) await conn.rollback();
        throw error;
    } finally {
        // Liberamos siempre la conexión al pool
        if (conn) conn.release();
    }
}

