import { Router } from 'express';
import { requireAdmin } from './auth.middleware.js';
import {
    crearAula,
    desactivarAula,
    listarAulas,
    modificarAula
} from '../services/aulas.service.js';

const router = Router();

// Publica únicamente las aulas activas para catálogos y selectores.
router.get('/', async (req, res) => {
    try {
        const aulas = await listarAulas();
        return res.status(200).json(aulas);
    } catch (error) {
        console.error('Error al consultar aulas:', error);
        return res.status(500).json({ error: 'Error interno al obtener las aulas' });
    }
});

// Crea un aula tras validar los campos proporcionados por el administrador.
router.post('/', requireAdmin, async (req, res) => {
    try {
        const aula = validarAula(req.body);
        const resultado = await crearAula(aula);
        return res.status(201).json(resultado);
    } catch (error) {
        return responderErrorAula(res, error, 'crear');
    }
});

// Aplica cambios parciales a un aula activa identificada por su ID.
router.patch('/:id', requireAdmin, async (req, res) => {
    const idAula = Number(req.params.id);
    if (!Number.isInteger(idAula) || idAula <= 0) {
        return res.status(400).json({ error: 'El ID del aula no es válido.' });
    }

    try {
        const cambios = validarAula(req.body, true);
        const modificada = await modificarAula(idAula, cambios);
        if (!modificada) {
            return res.status(404).json({ error: 'No existe un aula activa con ese ID.' });
        }

        return res.status(200).json({ id_aula: idAula });
    } catch (error) {
        return responderErrorAula(res, error, 'modificar');
    }
});

// Da de baja el aula sin borrar el registro histórico.
router.delete('/:id', requireAdmin, async (req, res) => {
    const idAula = Number(req.params.id);
    if (!Number.isInteger(idAula) || idAula <= 0) {
        return res.status(400).json({ error: 'El ID del aula no es válido.' });
    }

    try {
        const desactivada = await desactivarAula(idAula);
        if (!desactivada) {
            return res.status(404).json({ error: 'No existe un aula activa con ese ID.' });
        }

        return res.status(204).end();
    } catch (error) {
        console.error('Error al desactivar el aula:', error);
        return res.status(500).json({ error: 'Error interno al eliminar el aula.' });
    }
});

// Admite altas completas y modificaciones parciales, validando solo los campos recibidos.
function validarAula(datos, parcial = false) {
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
        throw crearErrorAula('Los datos del aula no son válidos.');
    }

    const camposPermitidos = [
        'nombre',
        'edificio',
        'planta',
        'capacidad',
        'equipamiento'
    ];
    if (parcial) camposPermitidos.push('imagen');
    if (Object.keys(datos).some(campo => !camposPermitidos.includes(campo))) {
        throw crearErrorAula('El formulario contiene campos no permitidos.');
    }

    const aula = {};
    for (const campo of ['nombre', 'edificio', 'planta']) {
        if (!parcial || Object.prototype.hasOwnProperty.call(datos, campo)) {
            if (typeof datos[campo] !== 'string') {
                throw crearErrorAula('El nombre, edificio o planta del aula no son válidos.');
            }
            aula[campo] = datos[campo].trim();
        }
    }

    if (!parcial || Object.prototype.hasOwnProperty.call(datos, 'capacidad')) {
        aula.capacidad = Number(datos.capacidad);
        if (!Number.isInteger(aula.capacidad) || aula.capacidad <= 0) {
            throw crearErrorAula('La capacidad debe ser un número entero positivo.');
        }
    }
    for (const campo of ['equipamiento', 'imagen']) {
        if (campo === 'imagen' && !parcial) continue;
        if (!parcial || Object.prototype.hasOwnProperty.call(datos, campo)) {
            if (datos[campo] !== null && typeof datos[campo] !== 'string') {
                throw crearErrorAula(`El campo ${campo} no es válido.`);
            }
            aula[campo] = typeof datos[campo] === 'string'
                ? datos[campo].trim() || null
                : null;
        }
    }

    if (!parcial || Object.prototype.hasOwnProperty.call(datos, 'nombre')) {
        if (!aula.nombre || aula.nombre.length > 50 ||
            !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ0-9\s]+$/.test(aula.nombre)) {
            throw crearErrorAula('El nombre debe tener hasta 50 caracteres y solo letras, números y espacios.');
        }
    }
    if (!parcial || Object.prototype.hasOwnProperty.call(datos, 'edificio')) {
        if (!aula.edificio || aula.edificio.length > 50 ||
            !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ0-9\s]+$/.test(aula.edificio)) {
            throw crearErrorAula('El edificio debe tener hasta 50 caracteres y solo letras, números y espacios.');
        }
    }
    if (!parcial || Object.prototype.hasOwnProperty.call(datos, 'planta')) {
        if ((!parcial && !aula.planta) || aula.planta.length > 20) {
            throw crearErrorAula('La planta es obligatoria y no puede superar los 20 caracteres.');
        }
    }
    if (aula.imagen && (aula.imagen.length > 255 || !esRutaImagenValida(aula.imagen))) {
        throw crearErrorAula('La URL de la imagen no es válida o supera los 255 caracteres.');
    }

    if (Object.keys(aula).length === 0) {
        throw crearErrorAula('Introduce al menos un dato para modificar el aula.');
    }
    return aula;
}

// Crea errores de validación con el código que usará la respuesta HTTP.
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

function crearErrorAula(mensaje, statusCode = 400) {
    const error = new Error(mensaje);
    error.statusCode = statusCode;
    return error;
}

// Mantiene un formato de error uniforme y evita revelar detalles internos al cliente.
function responderErrorAula(res, error, accion) {
    const statusCode = error.statusCode || 500;
    if (statusCode >= 500) {
        console.error(`Error al ${accion} el aula:`, error);
    }
    return res.status(statusCode).json({
        error: statusCode >= 500
            ? `Error interno al ${accion} el aula.`
            : error.message
    });
}

export default router;
