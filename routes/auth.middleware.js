import { obtenerPerfilUsuario } from '../services/auth.service.js';

function responderNoAutorizado(req, res, statusCode, mensaje) {
    if (req.originalUrl.startsWith('/api/')) {
        return res.status(statusCode).json({ error: mensaje });
    }

    return res.redirect(statusCode === 401 ? '/inicio_sesion' : '/');
}

export async function obtenerUsuarioActivoDeSesion(req, res) {
    const usuarioSesion = req.session?.usuario;
    if (!usuarioSesion) return null;

    try {
        const usuario = await obtenerPerfilUsuario(usuarioSesion.id_usuario);
        req.session.usuario = usuario;
        return usuario;
    } catch (error) {
        if (error.statusCode !== 403) throw error;

        await new Promise((resolve, reject) => {
            req.session.destroy(err => err ? reject(err) : resolve());
        });
        res.clearCookie('connect.sid', {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/'
        });
        return null;
    }
}

function responderErrorComprobacion(req, res, error) {
    console.error('Error al comprobar la cuenta de la sesión:', error);
    if (req.originalUrl.startsWith('/api/')) {
        return res.status(500).json({ error: 'Error interno al comprobar la sesión.' });
    }
    return res.status(500).send('Error interno del servidor');
}

export async function requireAuth(req, res, next) {
    try {
        const usuario = await obtenerUsuarioActivoDeSesion(req, res);
        if (!usuario) {
            return responderNoAutorizado(req, res, 401, 'Debes iniciar sesión con una cuenta activa para continuar.');
        }
        return next();
    } catch (error) {
        return responderErrorComprobacion(req, res, error);
    }
}

export function requireRole(rol) {
    return async (req, res, next) => {
        try {
            const usuario = await obtenerUsuarioActivoDeSesion(req, res);
            if (!usuario) {
                return responderNoAutorizado(req, res, 401, 'Debes iniciar sesión con una cuenta activa para continuar.');
            }

            if (usuario.rol !== rol) {
                return responderNoAutorizado(req, res, 403, 'No tienes permisos para realizar esta acción.');
            }

            return next();
        } catch (error) {
            return responderErrorComprobacion(req, res, error);
        }
    };
}

export const requireAdmin = requireRole('admin');
