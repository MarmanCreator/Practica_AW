//Aquí hacemos la consulta real a las tablas oficiales (cursos, docentes y aulas) usando JOIN para traer los nombres del docente y del aula junto a cada curso activo
import { readdirSync } from 'node:fs';
import { getConnection, query } from '../db/mariadb.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directorioImagenesCursos = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '..',
    'public',
    'img',
    'cursos'
);
export const IMAGENES_CURSOS = readdirSync(directorioImagenesCursos, { withFileTypes: true })
    .filter(archivo => archivo.isFile() && /\.(png|jpe?g|webp|gif)$/i.test(archivo.name))
    .map(archivo => `img/cursos/${archivo.name}`)
    .sort();

// Obtiene cursos activos junto con los nombres de sus aulas y docentes.
export async function listarCursos() {
    const sql = `
        SELECT
            c.id_curso,
            c.nombre,
            c.descripcion,
            c.fecha_inicio,
            c.fecha_fin,
            c.horario,
            c.plazas,
            CASE
                WHEN COALESCE(m.matriculas_activas, 0) >= c.plazas THEN 0
                ELSE c.plazas - COALESCE(m.matriculas_activas, 0)
            END AS plazas_disponibles,
            c.imagen,
            c.estado,
            c.id_docente,
            d.nombre AS docente_nombre,
            c.id_aula,
            a.nombre AS aula_nombre
        FROM cursos AS c
        JOIN docentes AS d ON d.id_docente = c.id_docente
        JOIN aulas AS a ON a.id_aula = c.id_aula
        LEFT JOIN (
            SELECT id_curso, COUNT(*) AS matriculas_activas
            FROM matriculas
            WHERE estado = 'activa'
            GROUP BY id_curso
        ) AS m ON m.id_curso = c.id_curso
        WHERE c.estado = 'activo'
        ORDER BY c.id_curso
    `;
    const cursos = await query(sql);
    return cursos.map(curso => ({
        ...curso,
        plazas_disponibles: Number(curso.plazas_disponibles)
    }));
}

// Carga en paralelo las opciones activas que necesitan los formularios de cursos.
export async function listarReferenciasCurso() {
    const [aulas, docentes] = await Promise.all([
        query(`
            SELECT id_aula, nombre
            FROM aulas
            WHERE estado = 'activa'
            ORDER BY id_aula
        `),
        query(`
            SELECT id_docente, nombre
            FROM docentes
            WHERE activo = 1
            ORDER BY id_docente
        `)
    ]);

    return { aulas, docentes, imagenes: IMAGENES_CURSOS };
}

// Verifica relaciones y conflictos de agenda antes de crear un curso activo.
export async function crearCurso(curso) {
    let conn;
    try {
        conn = await getConnection();
        await conn.beginTransaction();

        const aulas = await conn.query(
            "SELECT id_aula, capacidad FROM aulas WHERE id_aula = ? AND estado = 'activa' FOR UPDATE",
            [curso.id_aula]
        );
        const aula = aulas[0];
        if (!aula) {
            throw crearError("El aula seleccionada no existe o está inactiva.", 400);
        }
        if (Number(curso.plazas) > Number(aula.capacidad)) {
            throw crearError("Las plazas del curso no pueden superar la capacidad del aula.", 409);
        }

        const docentes = await conn.query(
            "SELECT id_docente FROM docentes WHERE id_docente = ? AND activo = 1 LIMIT 1 FOR UPDATE",
            [curso.id_docente]
        );
        if (docentes.length === 0) {
            throw crearError("El docente seleccionado no existe o está inactivo.", 400);
        }

        const cursoConNombre = await conn.query(
            "SELECT id_curso FROM cursos WHERE LOWER(nombre) = LOWER(?) AND estado = 'activo' LIMIT 1",
            [curso.nombre]
        );
        if (cursoConNombre.length > 0) {
            throw crearError("Ya existe un curso activo con ese nombre.", 409);
        }

        const mismoDocenteEnAula = await conn.query(
            `SELECT id_curso
            FROM cursos
            WHERE id_aula = ? AND id_docente = ? AND estado = 'activo'
                AND fecha_inicio <= ? AND fecha_fin >= ?
            LIMIT 1`,
            [curso.id_aula, curso.id_docente, curso.fecha_fin, curso.fecha_inicio]
        );
        if (mismoDocenteEnAula.length > 0) {
            throw crearError("Ya existe un curso activo en esa aula con ese docente.", 409);
        }

        const cursosEnAula = await conn.query(
            `SELECT horario
            FROM cursos
            WHERE id_aula = ? AND estado = 'activo'
                AND fecha_inicio <= ? AND fecha_fin >= ?`,
            [curso.id_aula, curso.fecha_fin, curso.fecha_inicio]
        );
        const horarioNuevo = analizarHorario(curso.horario);
        const horarioSolapado = cursosEnAula.some(cursoExistente => {
            const horarioExistente = analizarHorario(cursoExistente.horario);
            return horarioExistente &&
                horarioExistente.dias.some(dia => horarioNuevo.dias.includes(dia)) &&
                curso.hora_inicio < horarioExistente.hora_final &&
                curso.hora_final > horarioExistente.hora_inicio;
        });
        if (horarioSolapado) {
            throw crearError("Ya existe un curso en esa aula en ese horario.", 409);
        }

        const resultado = await conn.query(
            `INSERT INTO cursos
                (nombre, descripcion, fecha_inicio, fecha_fin, horario, plazas, imagen, estado, id_docente, id_aula)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'activo', ?, ?)`,
            [
                curso.nombre,
                curso.descripcion,
                curso.fecha_inicio,
                curso.fecha_fin,
                curso.horario,
                curso.plazas,
                curso.imagen,
                curso.id_docente,
                curso.id_aula
            ]
        );

        await conn.commit();
        return { id_curso: Number(resultado.insertId) };
    } catch (error) {
        if (conn) await conn.rollback();
        throw error;
    } finally {
        if (conn) conn.release();
    }
}

// Aplica los mismos controles de integridad y disponibilidad al editar un curso.
export async function modificarCurso(idCurso, curso) {
    let conn;
    try {
        conn = await getConnection();
        await conn.beginTransaction();

        const cursosEncontrados = await conn.query(
            "SELECT id_curso, id_docente, id_aula FROM cursos WHERE id_curso = ? AND estado = 'activo' LIMIT 1 FOR UPDATE",
            [idCurso]
        );
        if (cursosEncontrados.length === 0) {
            await conn.rollback();
            return false;
        }

        const cursoActual = cursosEncontrados[0];
        const aulas = await conn.query(
            "SELECT id_aula, capacidad, estado FROM aulas WHERE id_aula = ? FOR UPDATE",
            [curso.id_aula]
        );
        const aula = aulas[0];
        if (!aula || (Number(curso.id_aula) !== Number(cursoActual.id_aula) && aula.estado !== 'activa')) {
            throw crearError("El aula seleccionada no existe o está inactiva.", 400);
        }
        if (Number(curso.plazas) > Number(aula.capacidad)) {
            throw crearError("Las plazas del curso no pueden superar la capacidad del aula.", 409);
        }

        const matriculasActivas = await conn.query(
            "SELECT COUNT(*) AS ocupadas FROM matriculas WHERE id_curso = ? AND estado = 'activa'",
            [idCurso]
        );
        const plazasOcupadas = Number(matriculasActivas[0].ocupadas);
        if (plazasOcupadas > Number(curso.plazas)) {
            throw crearError(
                `No se puede reducir el curso a ${curso.plazas} plazas: ya tiene ${plazasOcupadas} matrículas activas.`,
                409
            );
        }

        if (curso.id_docente !== cursoActual.id_docente) {
            const docentes = await conn.query(
                "SELECT id_docente FROM docentes WHERE id_docente = ? AND activo = 1 LIMIT 1 FOR UPDATE",
                [curso.id_docente]
            );
            if (docentes.length === 0) {
                throw crearError("El docente seleccionado no existe o está inactivo.", 400);
            }
        }

        const cursoConNombre = await conn.query(
            "SELECT id_curso FROM cursos WHERE LOWER(nombre) = LOWER(?) AND estado = 'activo' AND id_curso <> ? LIMIT 1",
            [curso.nombre, idCurso]
        );
        if (cursoConNombre.length > 0) {
            throw crearError("Ya existe otro curso activo con ese nombre.", 409);
        }

        const mismoDocenteEnAula = await conn.query(
            `SELECT id_curso
            FROM cursos
            WHERE id_aula = ? AND id_docente = ? AND estado = 'activo'
                AND id_curso <> ? AND fecha_inicio <= ? AND fecha_fin >= ?
            LIMIT 1`,
            [curso.id_aula, curso.id_docente, idCurso, curso.fecha_fin, curso.fecha_inicio]
        );
        if (mismoDocenteEnAula.length > 0) {
            throw crearError("Ya existe un curso activo en esa aula con ese docente.", 409);
        }

        const cursosEnAula = await conn.query(
            `SELECT horario
            FROM cursos
            WHERE id_aula = ? AND estado = 'activo' AND id_curso <> ?
                AND fecha_inicio <= ? AND fecha_fin >= ?`,
            [curso.id_aula, idCurso, curso.fecha_fin, curso.fecha_inicio]
        );
        const horarioNuevo = analizarHorario(curso.horario);
        const horarioSolapado = cursosEnAula.some(cursoExistente => {
            const horarioExistente = analizarHorario(cursoExistente.horario);
            return horarioExistente &&
                horarioExistente.dias.some(dia => horarioNuevo.dias.includes(dia)) &&
                curso.hora_inicio < horarioExistente.hora_final &&
                curso.hora_final > horarioExistente.hora_inicio;
        });
        if (horarioSolapado) {
            throw crearError("Ya existe otro curso en esa aula con un horario que se solapa.", 409);
        }

        await conn.query(
            `UPDATE cursos
            SET nombre = ?, descripcion = ?, fecha_inicio = ?, fecha_fin = ?,
                horario = ?, plazas = ?, id_docente = ?, id_aula = ?, imagen = ?
            WHERE id_curso = ? AND estado = 'activo'`,
            [
                curso.nombre,
                curso.descripcion,
                curso.fecha_inicio,
                curso.fecha_fin,
                curso.horario,
                curso.plazas,
                curso.id_docente,
                curso.id_aula,
                curso.imagen,
                idCurso
            ]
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

// Desactiva un curso solo cuando no tiene matrículas activas.
export async function desactivarCurso(idCurso) {
    let conn;
    try {
        conn = await getConnection();
        await conn.beginTransaction();

        const cursos = await conn.query(
            "SELECT id_curso FROM cursos WHERE id_curso = ? AND estado = 'activo' FOR UPDATE",
            [idCurso]
        );
        if (cursos.length === 0) {
            await conn.rollback();
            return false;
        }

        const matriculasActivas = await conn.query(
            "SELECT COUNT(*) AS ocupadas FROM matriculas WHERE id_curso = ? AND estado = 'activa'",
            [idCurso]
        );
        const plazasOcupadas = Number(matriculasActivas[0].ocupadas);
        if (plazasOcupadas > 0) {
            throw crearError(
                "No se puede dar de baja el curso porque tiene alumnos matriculados.",
                409
            );
        }

        await conn.query(
            "UPDATE cursos SET estado = 'inactivo' WHERE id_curso = ? AND estado = 'activo'",
            [idCurso]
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

// Interpreta el horario guardado para poder comparar días e intervalos.
function analizarHorario(horario) {
    const coincidencia = horario.match(/^(.+)\s+(\d{2}:\d{2})-(\d{2}:\d{2})$/);
    if (!coincidencia) return null;

    const diasValidos = new Set(["lunes", "martes", "miercoles", "jueves", "viernes"]);
    const dias = coincidencia[1]
        .split(/\s*,\s*|\s+y\s+/i)
        .map(dia => dia.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));

    if (dias.length === 0 || dias.some(dia => !diasValidos.has(dia))) return null;

    return {
        dias,
        hora_inicio: coincidencia[2],
        hora_final: coincidencia[3]
    };
}

// Crea errores con código HTTP para que las rutas comuniquen validaciones y conflictos.
function crearError(mensaje, statusCode) {
    const error = new Error(mensaje);
    error.statusCode = statusCode;
    return error;
}