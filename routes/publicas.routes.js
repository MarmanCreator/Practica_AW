import { Router } from 'express';
import { routerDePaginas } from './paginas.js';
import { requireAdmin, requireAuth, requireRole } from './auth.middleware.js';

const paginasPublicas = new Set(['inicio_sesion', 'registro']);
const requireAlumno = requireRole('alumno');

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

router.get('/', (req, res) => {
  res.render('menu_inicio', { usuario: req.session?.usuario ?? null });
});

router.get('/cursos', requireAuth, (req, res) => {
  res.render('catalogo_cursos', { usuario: req.session?.usuario ?? null });
});

router.use(paginasRouter);

export default router;