import { Router } from 'express';
import { obtenerUsuarioActivoDeSesion, requireAuth } from './auth.middleware.js';
import {
    actualizarPerfilUsuario,
    autenticarUsuario,
    obtenerPerfilUsuario,
    registrarUsuario
} from '../services/auth.service.js';

const router = Router();

// El registro crea la cuenta, pero no inicia una sesión: después el usuario debe hacer login.
// Devuelve el identificador recién creado y traduce errores de dominio a códigos HTTP.
router.post('/register', async (req, res) => {
    try {
        const usuario = await registrarUsuario(req.body);
        return res.status(201).json({ id_usuario: usuario.id_usuario });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        if (statusCode >= 500) {
            console.error('Error al registrar usuario:', error);
        }
        return res.status(statusCode).json({
            error: statusCode >= 500
                ? 'Error interno al registrar el usuario.'
                : error.message
        });
    }
});

// Verifica las credenciales y crea una sesión nueva tras autenticar al usuario.
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body || {};
        const usuario = await autenticarUsuario(email, password);
        if (!usuario) {
            return res.status(401).json({
                error: 'Correo electrónico o contraseña incorrectos.'
            });
        }

        // Se renueva el identificador para no reutilizar una sesión previa.
        await new Promise((resolve, reject) => {
            req.session.regenerate(error => error ? reject(error) : resolve());
        });
        // El servicio devuelve datos públicos del usuario, nunca su contraseña.
        req.session.usuario = usuario;
        // Al guardar la sesión, express-session envía la cookie con su identificador.
        await new Promise((resolve, reject) => {
            req.session.save(error => error ? reject(error) : resolve());
        });

        res.set('Cache-Control', 'no-store');
        return res.status(200).json({ usuario });
    } catch (error) {
        console.error('Error al iniciar sesión:', error);
        return res.status(500).json({ error: 'Error interno al iniciar sesión.' });
    }
});

// Obtiene los datos actuales del perfil autenticado y los refresca en la sesión.
router.get('/profile', requireAuth, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
        const usuario = await obtenerPerfilUsuario(req.session.usuario.id_usuario);
        req.session.usuario = usuario;
        await new Promise((resolve, reject) => {
            req.session.save(error => error ? reject(error) : resolve());
        });
        return res.status(200).json({ usuario });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        if (statusCode >= 500) {
            console.error('Error al consultar el perfil:', error);
        }
        return res.status(statusCode).json({
            error: statusCode >= 500
                ? 'Error interno al consultar el perfil.'
                : error.message
        });
    }
});

// Actualiza el perfil y mantiene sincronizada la información de sesión.
router.put('/profile', requireAuth, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
        const usuario = await actualizarPerfilUsuario(
            req.session.usuario.id_usuario,
            req.body
        );
        req.session.usuario = usuario;
        await new Promise((resolve, reject) => {
            req.session.save(error => error ? reject(error) : resolve());
        });
        return res.status(200).json({ usuario });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        if (statusCode >= 500) {
            console.error('Error al actualizar el perfil:', error);
        }
        return res.status(statusCode).json({
            error: statusCode >= 500
                ? 'Error interno al actualizar el perfil.'
                : error.message
        });
    }
});

// Los scripts del navegador consultan este endpoint; las sesiones inactivas se invalidan.
router.get('/session', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
        const usuario = await obtenerUsuarioActivoDeSesion(req, res);
        return res.status(200).json({ usuario });
    } catch (error) {
        console.error('Error al comprobar la sesión:', error);
        return res.status(500).json({ error: 'Error interno al comprobar la sesión.' });
    }
});

// Cerrar sesión elimina los datos del servidor y después borra la cookie del navegador.
router.post('/logout', async (req, res) => {
    try {
        await new Promise((resolve, reject) => {
            req.session.destroy(error => error ? reject(error) : resolve());
        });
        res.clearCookie('connect.sid', {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/'
        });
        return res.status(204).end();
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
        return res.status(500).json({ error: 'No se pudo cerrar la sesión.' });
    }
});

export default router;
