import { Router } from 'express';
import { requireAdmin, requireAuth, requireRole } from './auth.middleware.js';
import {
    cambiarEstadoMatricula,
    listarMatriculasAdmin,
    listarMatriculasPorUsuario,
    matricularAlumno,
    obtenerMatriculaPorId
} from '../services/matriculas.service.js';

const router = Router();
const requireAlumno = requireRole('alumno');

// Proporciona a administración el listado global de matrículas activas.
router.get('/admin', requireAdmin, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
        const matriculas = await listarMatriculasAdmin();
        return res.status(200).json(matriculas);
    } catch (error) {
        console.error('Error al consultar matrículas para administración:', error);
        return res.status(500).json({ error: 'Error interno al obtener las matrículas.' });
    }
});

// Devuelve un detalle al administrador o al alumno propietario de la matrícula.
router.get('/:id', requireAuth, async (req, res) => {
    const usuario = req.session.usuario;
    if (usuario.rol !== 'admin' && usuario.rol !== 'alumno') {
        return res.status(403).json({ error: 'No tienes permiso para consultar esta matrícula.' });
    }

    try {
        const idUsuario = usuario.rol === 'admin' ? null : usuario.id_usuario;
        const matricula = await obtenerMatriculaPorId(req.params.id, idUsuario);
        if (!matricula) {
            return res.status(404).json({ error: 'No se encontró la matrícula solicitada.' });
        }

        res.set('Cache-Control', 'no-store');
        return res.status(200).json(matricula);
    } catch (error) {
        const statusCode = error.statusCode || 500;
        if (statusCode >= 500) {
            console.error('Error al consultar el detalle de la matrícula:', error);
        }
        return res.status(statusCode).json({
            error: statusCode >= 500
                ? 'Error interno al obtener la matrícula.'
                : error.message
        });
    }
});

// Consulta las matrículas del alumno autenticado
// El identificador del propietario procede de la sesión, no de parámetros del cliente.
router.get('/', requireAlumno, async (req, res) => {
    try {
        const idUsuario = req.session.usuario.id_usuario;
        const matriculas = await listarMatriculasPorUsuario(idUsuario);
        return res.status(200).json(matriculas);
    } catch (error) {
        const statusCode = error.statusCode || 500;
        if (statusCode >= 500) {
            console.error('Error al consultar matrículas:', error);
        }
        return res.status(statusCode).json({
            error: statusCode >= 500
                ? 'Error interno al obtener las matrículas.'
                : error.message
        });
    }
});

// Cancela o reactiva una matrícula perteneciente al alumno autenticado
// El servicio comprueba propiedad, estado del curso y disponibilidad antes del cambio.
router.patch('/:id/estado', requireAlumno, async (req, res) => {
    try {
        const idUsuario = req.session.usuario.id_usuario;
        const { id } = req.params;
        const { estado } = req.body || {};

        const resultado = await cambiarEstadoMatricula(idUsuario, id, estado);
        return res.status(200).json(resultado);
    } catch (error) {
        const statusCode = error.statusCode || 500;
        if (statusCode >= 500) {
            console.error('Error al actualizar estado de matrícula:', error);
        }
        return res.status(statusCode).json({
            error: statusCode >= 500
                ? 'Error interno al actualizar el estado de la matrícula.'
                : error.message
        });
    }
});


// Alta de matrícula (o reactivación si el alumno ya la había cancelado)
// Distingue entre una fila nueva y la reactivación de una matrícula previa.
router.post('/', requireAlumno, async (req, res) => {
    try {
        // El id_usuario SIEMPRE sale de la sesión del servidor, nunca del cliente
        const idUsuario = req.session.usuario.id_usuario;
        const { id_curso } = req.body || {};

        const resultado = await matricularAlumno(idUsuario, id_curso);

        // 200 si hemos reactivado una fila cancelada (UPDATE), 201 si se ha creado nueva (INSERT)
        const statusCode = resultado.reactivada ? 200 : 201;
        return res.status(statusCode).json(resultado);
    } catch (error) {
        const statusCode = error.statusCode || 500;
        if (statusCode >= 500) {
            console.error('Error al matricular alumno:', error);
        }
        return res.status(statusCode).json({
            error: statusCode >= 500
                ? 'Error interno al procesar la matrícula.'
                : error.message
        });
    }
});


export default router;
