import { Router } from 'express';
import { routerDePaginas } from './paginas.js';
import { requireAdmin, requireAuth } from './auth.middleware.js';

// Páginas de views/  ->  /aulas, /catalogo_cursos, /inicio_sesion ...
const paginasPrivadas = new Set([
  'cerrar_sesion',
  'consultar_perfil',
  'mis_matriculas',
  'perfil',
  'detalle_matricula'
]);

// El router común sirve muchos HTML; este callback protege solo las páginas privadas.
// Aplica autenticación o permisos de administración solo a las vistas que lo requieren.
const paginasRouter = routerDePaginas('', (req, res, next) => {
  const pagina = req.params.pagina;

  if (paginasPrivadas.has(pagina)) return requireAuth(req, res, next);
  if (pagina === 'administracion' || pagina === 'detalle_usuario') {
    return requireAdmin(req, res, next);
  }

  return next();
});

const router = Router();

// Presenta la portada con el usuario de sesión, si existe.
router.get('/', (req, res) => {
  res.render('menu_inicio', { usuario: req.session?.usuario ?? null });
});

// Mantiene disponible el catálogo en su ruta corta.
router.get('/cursos', (req, res) => {
  res.render('catalogo_cursos', { usuario: req.session?.usuario ?? null });
});

router.use(paginasRouter);

export default router;