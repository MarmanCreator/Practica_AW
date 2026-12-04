import { Router } from 'express';
import { guardarConsultaContacto } from '../services/contacto.service.js';

const router = Router();
const motivosPermitidos = new Set(['consulta', 'sugerencia', 'reclamo', 'otro']);

// Valida la consulta entrante y la guarda antes de confirmar su recepción.
router.post('/', async (req, res) => {
    res.set('Cache-Control', 'no-store');

    let consulta;
    try {
        consulta = validarConsultaContacto(req.body);
    } catch (error) {
        return res.status(400).json({ error: error.message });
    }

    try {
        const idConsulta = await guardarConsultaContacto(consulta);
        return res.status(201).json({ id_consulta: idConsulta });
    } catch (error) {
        console.error('Error al guardar la consulta de contacto:', error);
        return res.status(500).json({
            error: 'No se pudo guardar la consulta. Inténtalo de nuevo más tarde.'
        });
    }
});

// Limita los campos y formatos aceptados por el formulario público de contacto.
function validarConsultaContacto(datos) {
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
        throw new Error('Los datos del formulario no son válidos.');
    }

    const camposPermitidos = [
        'nombre',
        'email',
        'telefono',
        'motivo',
        'asunto',
        'mensaje'
    ];
    if (Object.keys(datos).some(campo => !camposPermitidos.includes(campo))) {
        throw new Error('El formulario contiene campos no permitidos.');
    }

    const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
    const email = typeof datos.email === 'string'
        ? datos.email.trim().toLowerCase()
        : '';
    const telefono = typeof datos.telefono === 'string'
        ? datos.telefono.trim()
        : '';
    const motivo = typeof datos.motivo === 'string' ? datos.motivo : '';
    const asunto = typeof datos.asunto === 'string' ? datos.asunto.trim() : '';
    const mensaje = typeof datos.mensaje === 'string' ? datos.mensaje.trim() : '';

    if (!nombre || nombre.length > 100) {
        throw new Error('El nombre es obligatorio y no puede superar los 100 caracteres.');
    }
    if (!email || email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Introduce un correo electrónico válido (máximo 150 caracteres).');
    }
    if (!/^[0-9]{9}$/.test(telefono)) {
        throw new Error('El teléfono debe contener exactamente 9 números.');
    }
    if (!motivosPermitidos.has(motivo)) {
        throw new Error('Selecciona un motivo de contacto válido.');
    }
    if (!asunto || asunto.length > 150) {
        throw new Error('El asunto es obligatorio y no puede superar los 150 caracteres.');
    }
    if (!mensaje || mensaje.length > 10000) {
        throw new Error('El mensaje es obligatorio y no puede superar los 10000 caracteres.');
    }

    return { nombre, email, telefono, motivo, asunto, mensaje };
}

export default router;
