import { Router } from 'express';

import { requireAdmin, requireAuth, requireRole } from './auth.middleware.js';
import { matricularAlumno, 
    listarMatriculasPorUsuario, 
    listarMatriculasAdmin,
    obtenerMatriculaPorId,
    cambiarEstadoMatricula, 
    obtenerReferenciasMatriculaAdmin, 
    obtenerMatriculasActivasAdmin,
    cancelarMatriculaAdmin} from '../services/matriculas.service.js';


const router = Router();
const requireAlumno = requireRole('alumno');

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


router.post('/', requireAlumno, async (req, res) => {
    try {
        const idUsuario = req.session.usuario.id_usuario;
        const { id_curso } = req.body || {};

        const resultado = await matricularAlumno(idUsuario, id_curso);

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

router.get('/admin/referencias', requireAdmin, async (req, res) => {
    try {
        const referencias = await obtenerReferenciasMatriculaAdmin();
        return res.status(200).json(referencias);
    } catch (error) {
        console.error('Error al cargar referencias de matrícula:', error);
        return res.status(500).json({ error: 'Error interno al cargar alumnos y cursos.' });
    }
});

router.post('/admin', requireAdmin, async (req, res) => {
    try {
        const { id_usuario, id_curso } = req.body || {};
        const usuarioId = Number(id_usuario);

        if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
            return res.status(400).json({ error: 'Debes seleccionar un estudiante válido.' });
        }

        const resultado = await matricularAlumno(usuarioId, id_curso);
        const statusCode = resultado.reactivada ? 200 : 201;
        return res.status(statusCode).json(resultado);
    } catch (error) {
        const statusCode = error.statusCode || 500;
        if (statusCode >= 500) {
            console.error('Error al crear matrícula desde admin:', error);
        }
        return res.status(statusCode).json({
            error: statusCode >= 500
                ? 'Error interno al registrar la matrícula.'
                : error.message
        });
    }
});

router.get('/admin/activas', requireAdmin, async (req, res) => {
    try {
        const activas = await obtenerMatriculasActivasAdmin();
        return res.status(200).json(activas);
    } catch (error) {
        console.error('Error al obtener matrículas activas para admin:', error);
        return res.status(500).json({ error: 'Error interno al cargar las matrículas activas.' });
    }
});

router.patch('/admin/:id/cancelar', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const resultado = await cancelarMatriculaAdmin(id);
        return res.status(200).json(resultado);
    } catch (error) {
        const statusCode = error.statusCode || 500;
        if (statusCode >= 500) {
            console.error('Error al cancelar matrícula desde admin:', error);
        }
        return res.status(statusCode).json({
            error: statusCode >= 500
                ? 'Error interno al cancelar la matrícula.'
                : error.message
        });
    }
});


export default router;
