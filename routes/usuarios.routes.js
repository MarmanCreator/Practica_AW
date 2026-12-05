import { Router } from 'express';
import { requireAdmin } from './auth.middleware.js';
import {
    cambiarEstadoUsuario,
    IMAGENES_USUARIOS,
    listarUsuarios,
    modificarUsuario,
    obtenerUsuarioPorId
} from '../services/usuarios.service.js';

const router = Router();

router.use(requireAdmin);

router.get('/', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
        const usuarios = await listarUsuarios();
        return res.status(200).json(usuarios);
    } catch (error) {
        console.error('Error al consultar usuarios:', error);
        return res.status(500).json({ error: 'Error interno al obtener los usuarios.' });
    }
});

router.get('/imagenes', (req, res) => {
    return res.status(200).json(IMAGENES_USUARIOS);
});

router.get('/:id', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const idUsuario = Number(req.params.id);
    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
        return res.status(400).json({ error: 'El ID del usuario no es válido.' });
    }

    try {
        const usuario = await obtenerUsuarioPorId(idUsuario);
        if (!usuario) {
            return res.status(404).json({ error: 'No existe ningún usuario con ese ID.' });
        }

        return res.status(200).json(usuario);
    } catch (error) {
        console.error('Error al consultar el usuario:', error);
        return res.status(500).json({ error: 'Error interno al obtener el usuario.' });
    }
});

router.patch('/:id', async (req, res) => {
    const idUsuario = Number(req.params.id);
    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
        return res.status(400).json({ error: 'El ID del usuario no es válido.' });
    }

    let cambios;
    try {
        cambios = validarCambiosUsuario(req.body);
    } catch (error) {
        return res.status(error.statusCode || 400).json({ error: error.message });
    }

    try {
        const usuario = await modificarUsuario(idUsuario, cambios);
        if (!usuario) {
            return res.status(404).json({ error: 'No existe un usuario activo con ese ID.' });
        }

        if (Number(req.session.usuario.id_usuario) === idUsuario) {
            req.session.usuario.nombre = usuario.nombre;
            req.session.usuario.email = usuario.email;
            await new Promise((resolve, reject) => {
                req.session.save(error => error ? reject(error) : resolve());
            });
        }

        return res.status(200).json(usuario);
    } catch (error) {
        const statusCode = error.statusCode || 500;
        if (statusCode >= 500) {
            console.error('Error al modificar el usuario:', error);
        }
        return res.status(statusCode).json({
            error: statusCode >= 500
                ? 'Error interno al modificar el usuario.'
                : error.message
        });
    }
});

router.patch('/:id/estado', async (req, res) => {
    const idUsuario = Number(req.params.id);
    const activo = req.body?.activo;

    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
        return res.status(400).json({ error: 'El ID del usuario no es válido.' });
    }
    if (activo !== 0 && activo !== 1) {
        return res.status(400).json({ error: 'El estado del usuario no es válido.' });
    }
    if (activo === 0 && Number(req.session.usuario.id_usuario) === idUsuario) {
        return res.status(400).json({ error: 'No puedes desactivar el usuario de la sesión actual.' });
    }

    try {
        const actualizado = await cambiarEstadoUsuario(idUsuario, activo);
        if (!actualizado) {
            return res.status(404).json({ error: 'No existe ningún usuario con ese ID.' });
        }

        return res.status(200).json({ id_usuario: idUsuario, activo });
    } catch (error) {
        console.error('Error al cambiar el estado del usuario:', error);
        return res.status(500).json({ error: 'Error interno al cambiar el estado del usuario.' });
    }
});

function validarCambiosUsuario(datos) {
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
        throw crearErrorValidacion('Los datos del usuario no son válidos.');
    }
    if (Object.keys(datos).some(campo => !['nombre', 'email', 'imagen'].includes(campo))) {
        throw crearErrorValidacion('Solo se pueden modificar el nombre, el correo electrónico y la imagen.');
    }
    if (datos.nombre !== undefined && typeof datos.nombre !== 'string' ||
        datos.email !== undefined && typeof datos.email !== 'string' ||
        datos.imagen !== undefined && typeof datos.imagen !== 'string') {
        throw crearErrorValidacion('El nombre, el correo electrónico o la imagen no son válidos.');
    }

    const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
    const email = typeof datos.email === 'string' ? datos.email.trim().toLowerCase() : '';
    const incluyeImagen = Object.prototype.hasOwnProperty.call(datos, 'imagen');

    if (!nombre && !email && !incluyeImagen) {
        throw crearErrorValidacion('Introduce un nombre, correo electrónico o imagen para modificar.');
    }
    if (nombre && (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(nombre) || nombre.length > 100)) {
        throw crearErrorValidacion('El nombre solo puede contener letras y espacios y no superar los 100 caracteres.');
    }
    if (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150)) {
        throw crearErrorValidacion('El correo electrónico no es válido.');
    }
    if (incluyeImagen && datos.imagen !== '' && !IMAGENES_USUARIOS.includes(datos.imagen)) {
        throw crearErrorValidacion('La imagen seleccionada no es válida.');
    }

    const cambios = {};
    if (nombre) cambios.nombre = nombre;
    if (email) cambios.email = email;
    if (incluyeImagen) cambios.imagen = datos.imagen;
    return cambios;
}

function crearErrorValidacion(mensaje) {
    const error = new Error(mensaje);
    error.statusCode = 400;
    return error;
}

export default router;
