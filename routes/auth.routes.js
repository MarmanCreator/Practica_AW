import { Router } from 'express';
import { autenticarUsuario, registrarUsuario } from '../services/auth.service.js';

const router = Router();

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

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body || {};
        const usuario = await autenticarUsuario(email, password);
        if (!usuario) {
            return res.status(401).json({
                error: 'Correo electrónico o contraseña incorrectos.'
            });
        }

        await new Promise((resolve, reject) => {
            req.session.regenerate(error => error ? reject(error) : resolve());
        });
        req.session.usuario = usuario;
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

router.get('/session', (req, res) => {
    res.set('Cache-Control', 'no-store');
    return res.status(200).json({ usuario: req.session?.usuario || null });
});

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
