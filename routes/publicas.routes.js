import { Router } from 'express';
import { routerDePaginas } from './paginas.js';
import { requireAdmin, requireAuth, requireRole } from './auth.middleware.js';

// Sin sesión solo se dejan públicas las vistas necesarias para entrar o registrarse.
const paginasPublicas = new Set(['inicio_sesion', 'registro']);
const requireAlumno = requireRole('alumno');

// El router común exige sesión para las páginas y conserva las restricciones de rol.
const paginasRouter = routerDePaginas('', (req, res, next) => {
  const pagina = req.params.pagina;

  if (paginasPublicas.has(pagina)) return next();
  if (pagina === 'administracion' || pagina === 'detalle_usuario') {
    return requireAdmin(req, res, next);
  }
  if (pagina === 'mis_matriculas') {
    return requireAlumno(req, res, next);
  }

  return requireAuth(req, res, next);
});

const router = Router();

// Presenta la portada con el usuario de sesión, si existe.
router.get('/', (req, res) => {
  res.render('menu_inicio', { usuario: req.session?.usuario ?? null });
});

// El catálogo en su ruta corta también requiere una sesión.
router.get('/cursos', requireAuth, (req, res) => {
  res.render('catalogo_cursos', { usuario: req.session?.usuario ?? null });
});

router.use(paginasRouter);

export default router;