import { Router } from 'express';

import { requireAdmin, requireAuth, requireRole } from './auth.middleware.js';
import { matricularAlumno, 
    listarMatriculasPorUsuario, 
    listarMatriculasAdmin,
    obtenerMatriculaPorId,
    cambiarEstadoMatricula, 
    obtenerReferenciasMatriculaAdmin, 
    modificarMatriculaAdmin, 
    obtenerDatosModificarMatriculaAdmin, 
    obtenerMatriculasActivasAdmin,
    cancelarMatriculaAdmin} from '../services/matriculas.service.js';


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

// Referencias para el formulario de alta de matrícula (solo accesible para admin)
router.get('/admin/referencias', requireAdmin, async (req, res) => {
    try {
        // Pedimos al servicio los alumnos activos y cursos activos con plazas libres
        const referencias = await obtenerReferenciasMatriculaAdmin();
        // Respondemos con código 200 y el objeto JSON
        return res.status(200).json(referencias);
    } catch (error) {
        // Registramos el error en la consola del servidor para depuración
        console.error('Error al cargar referencias de matrícula:', error);
        // Devolvemos un mensaje genérico con estado 500 sin exponer detalles internos
        return res.status(500).json({ error: 'Error interno al cargar alumnos y cursos.' });
    }
});

// Alta de matrícula realizada por un administrador para un alumno concreto
router.post('/admin', requireAdmin, async (req, res) => {
    try {
        // Extraemos id_usuario e id_curso del cuerpo JSON (o un objeto vacío si no viene body)
        const { id_usuario, id_curso } = req.body || {};
        // Convertimos id_usuario a número para validar que sea un entero positivo
        const usuarioId = Number(id_usuario);

        // Si no es un entero válido mayor que 0, cortamos y devolvemos 400 (Bad Request)
        if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
            return res.status(400).json({ error: 'Debes seleccionar un estudiante válido.' });
        }

        // Ejecutamos la lógica transaccional de alta/reactivación/comprobación de plazas y duplicados
        const resultado = await matricularAlumno(usuarioId, id_curso);
        // Si se reactivó una fila cancelada devolvemos 200; si se creó una nueva devolvemos 201
        const statusCode = resultado.reactivada ? 200 : 201;
        return res.status(statusCode).json(resultado);
    } catch (error) {
        // Si el error viene con statusCode propio (ej. 400, 404, 409), usamos ese; si no, 500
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

// Modifica una matrícula existente desde el panel de administración (solo admin)
router.put('/admin/:id', requireAdmin, async (req, res) => {
    try {
        // Obtenemos el ID de la matrícula desde la ruta y los campos a editar desde el cuerpo JSON
        const { id } = req.params;
        const { id_usuario, id_curso, estado } = req.body || {};

        // Delegamos la validación y la transacción al servicio
        const resultado = await modificarMatriculaAdmin(id, { id_usuario, id_curso, estado });
        return res.status(200).json(resultado);
    } catch (error) {
        // Usamos el statusCode de negocio si existe (400, 403, 404, 409) o 500 si es error interno
        const statusCode = error.statusCode || 500;
        if (statusCode >= 500) {
            console.error('Error al modificar matrícula desde admin:', error);
        }
        return res.status(statusCode).json({
            error: statusCode >= 500
                ? 'Error interno al modificar la matrícula.'
                : error.message
        });
    }
});

// Devuelve matrículas, alumnos activos y cursos activos para rellenar el formulario de modificar (solo admin)
router.get('/admin/modificar-datos', requireAdmin, async (req, res) => {
    try {
        // Pedimos al servicio los datos necesarios para los tres <select> del formulario
        const datos = await obtenerDatosModificarMatriculaAdmin();
        return res.status(200).json(datos);
    } catch (error) {
        console.error('Error al cargar datos para modificar matrícula:', error);
        return res.status(500).json({ error: 'Error interno al cargar los datos de modificación.' });
    }
});



// Devuelve todas las matrículas activas para el desplegable de cancelar/eliminar matrícula (solo admin)
router.get('/admin/activas', requireAdmin, async (req, res) => {
    try {
        // Consultamos las matrículas activas en el servicio
        const activas = await obtenerMatriculasActivasAdmin();
        return res.status(200).json(activas);
    } catch (error) {
        console.error('Error al obtener matrículas activas para admin:', error);
        return res.status(500).json({ error: 'Error interno al cargar las matrículas activas.' });
    }
});

// Cancela (desactiva) una matrícula activa desde el panel de administración (solo admin)
router.patch('/admin/:id/cancelar', requireAdmin, async (req, res) => {
    try {
        // Recogemos el ID de la matrícula desde la URL
        const { id } = req.params;
        // Ejecutamos la cancelación transaccional en el servicio
        const resultado = await cancelarMatriculaAdmin(id);
        return res.status(200).json(resultado);
    } catch (error) {
        // Devolvemos el código HTTP del error de negocio (400, 404, 409) o 500 si es error interno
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
