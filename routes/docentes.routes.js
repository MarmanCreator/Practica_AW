import { Router } from 'express';
import { requireAdmin } from './auth.middleware.js';
import {
    crearDocente,
    desactivarDocente,
    listarDocentes,
    modificarDocente
} from '../services/docentes.service.js';

const router = Router();

// Esta ruta '/' se convertirá en '/api/docentes' al montarla en app.js
// El listado activo es público para poder mostrar docentes y poblar selectores.
router.get('/', async (req, res) => {
    try {
        const docentes = await listarDocentes();
        res.status(200).json(docentes);
    } catch (err) {
        console.error('Error al consultar docentes:', err);
        res.status(500).json({ error: 'Error interno al obtener los docentes' });
    }
});

// Registra un docente nuevo; la ruta solo admite administradores.
router.post('/', requireAdmin, async (req, res) => {
    try {
        const docente = validarDocente(req.body);
        const resultado = await crearDocente(docente);
        return res.status(201).json(resultado);
    } catch (error) {
        return responderErrorDocente(res, error, 'crear');
    }
});

// Actualiza únicamente los campos recibidos para un docente activo.
router.patch('/:id', requireAdmin, async (req, res) => {
    const idDocente = Number(req.params.id);
    if (!Number.isInteger(idDocente) || idDocente <= 0) {
        return res.status(400).json({ error: 'El ID del docente no es válido.' });
    }

    try {
        const cambios = validarDocente(req.body, true);
        const modificado = await modificarDocente(idDocente, cambios);
        if (!modificado) {
            return res.status(404).json({ error: 'No existe un docente activo con ese ID.' });
        }

        return res.status(200).json({ id_docente: idDocente });
    } catch (error) {
        return responderErrorDocente(res, error, 'modificar');
    }
});

// Desactiva al docente de forma lógica para conservar sus referencias históricas.
router.delete('/:id', requireAdmin, async (req, res) => {
    const idDocente = Number(req.params.id);
    if (!Number.isInteger(idDocente) || idDocente <= 0) {
        return res.status(400).json({ error: 'El ID del docente no es válido.' });
    }

    try {
        const desactivado = await desactivarDocente(idDocente);
        if (!desactivado) {
            return res.status(404).json({ error: 'No existe un docente activo con ese ID.' });
        }

        return res.status(204).end();
    } catch (error) {
        console.error('Error al desactivar el docente:', error);
        return res.status(500).json({ error: 'Error interno al eliminar el docente.' });
    }
});

// Valida campos obligatorios y opcionales tanto para altas como para cambios parciales.
function validarDocente(datos, parcial = false) {
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
        throw crearErrorDocente('Los datos del docente no son válidos.');
    }

    const camposPermitidos = ['nombre', 'email', 'especialidad', 'telefono'];
    if (parcial) camposPermitidos.push('foto');
    if (Object.keys(datos).some(campo => !camposPermitidos.includes(campo))) {
        throw crearErrorDocente('El formulario contiene campos no permitidos.');
    }

    const docente = {};
    for (const campo of ['nombre', 'email', 'especialidad']) {
        if (!parcial || Object.prototype.hasOwnProperty.call(datos, campo)) {
            if (typeof datos[campo] !== 'string') {
                throw crearErrorDocente(`El campo ${campo} no es válido.`);
            }
            docente[campo] = datos[campo].trim();
        }
    }
    for (const campo of ['telefono', 'foto']) {
        if (campo === 'foto' && !parcial) continue;
        if (!parcial || Object.prototype.hasOwnProperty.call(datos, campo)) {
            if (datos[campo] !== null && typeof datos[campo] !== 'string') {
                throw crearErrorDocente(`El campo ${campo} no es válido.`);
            }
            docente[campo] = typeof datos[campo] === 'string'
                ? datos[campo].trim() || null
                : null;
        }
    }

    if (!parcial || Object.prototype.hasOwnProperty.call(datos, 'nombre')) {
        if (!docente.nombre || docente.nombre.length > 100 ||
            !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(docente.nombre)) {
            throw crearErrorDocente('El nombre del docente solo puede contener letras y espacios y no superar los 100 caracteres.');
        }
    }
    if (!parcial || Object.prototype.hasOwnProperty.call(datos, 'email')) {
        docente.email = docente.email.toLowerCase();
        if (!docente.email || docente.email.length > 150 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(docente.email)) {
            throw crearErrorDocente('El correo electrónico no es válido.');
        }
    }
    if (!parcial || Object.prototype.hasOwnProperty.call(datos, 'especialidad')) {
        if (!docente.especialidad || docente.especialidad.length > 100 ||
            !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(docente.especialidad)) {
            throw crearErrorDocente('La especialidad solo puede contener letras y espacios y no superar los 100 caracteres.');
        }
    }
    if (!parcial || Object.prototype.hasOwnProperty.call(datos, 'telefono')) {
        if ((!parcial && !docente.telefono) ||
            (docente.telefono && (docente.telefono.length > 20 || !/^[\d\s]+$/.test(docente.telefono)))) {
            throw crearErrorDocente('El teléfono no es válido y no puede superar los 20 caracteres.');
        }
    }
    if (docente.foto && (docente.foto.length > 255 || !esRutaImagenValida(docente.foto))) {
        throw crearErrorDocente('La URL de la foto no es válida o supera los 255 caracteres.');
    }

    if (Object.keys(docente).length === 0) {
        throw crearErrorDocente('Introduce al menos un dato para modificar el docente.');
    }
    return docente;
}

function esRutaImagenValida(imagen) {
    if (/^https?:\/\//i.test(imagen)) {
        try {
            const url = new URL(imagen);
            return Boolean(url.hostname);
        } catch {
            return false;
        }
    }

    return !/^[a-z][a-z\d+.-]*:/i.test(imagen) && !imagen.startsWith('//');
}

// Adjunta el estado HTTP al error que se devolverá a la ruta.
function crearErrorDocente(mensaje, statusCode = 400) {
    const error = new Error(mensaje);
    error.statusCode = statusCode;
    return error;
}

// Normaliza las respuestas de error de las operaciones CRUD de docentes.
function responderErrorDocente(res, error, accion) {
    const statusCode = error.statusCode || 500;
    if (statusCode >= 500) {
        console.error(`Error al ${accion} el docente:`, error);
    }
    return res.status(statusCode).json({
        error: statusCode >= 500
            ? `Error interno al ${accion} el docente.`
            : error.message
    });
}

export default router;