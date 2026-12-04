// Las API reciben códigos JSON; las páginas normales redirigen a una vista adecuada.
// Unifica la respuesta de acceso denegado según se trate de una API o una página.
function responderNoAutorizado(req, res, statusCode, mensaje) {
    if (req.originalUrl.startsWith('/api/')) {
        return res.status(statusCode).json({ error: mensaje });
    }

    return res.redirect(statusCode === 401 ? '/inicio_sesion' : '/');
}

// Exige que exista una sesión autenticada antes de continuar con la petición.
export function requireAuth(req, res, next) {
    // req.session.usuario solo existe después de validar el login.
    if (req.session?.usuario) {
        return next();
    }

    return responderNoAutorizado(req, res, 401, 'Debes iniciar sesión para continuar.');
}

// Genera un middleware que, además de autenticar, exige un rol concreto.
export function requireRole(rol) {
    return (req, res, next) => {
        if (!req.session?.usuario) {
            return responderNoAutorizado(req, res, 401, 'Debes iniciar sesión para continuar.');
        }

        // Estar autenticado no basta: aquí se comprueba además el rol requerido.
        if (req.session.usuario.rol !== rol) {
            return responderNoAutorizado(req, res, 403, 'No tienes permisos para realizar esta acción.');
        }

        return next();
    };
}

export const requireAdmin = requireRole('admin');
