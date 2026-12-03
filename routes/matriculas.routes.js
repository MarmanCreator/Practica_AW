import { Router } from 'express';
import { requireRole } from './auth.middleware.js';
import { matricularAlumno, listarMatriculasPorUsuario, cambiarEstadoMatricula} from '../services/matriculas.service.js';

const router = Router();
const requireAlumno = requireRole('alumno');



// Consulta las matrículas del alumno autenticado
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
