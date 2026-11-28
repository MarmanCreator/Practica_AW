import { routerDePaginas, VIEWS } from './paginas.js';
import { requireAdmin, requireAuth, requireRole } from './auth.middleware.js';

// Páginas de views/  ->  /aulas, /catalogo_cursos, /inicio_sesion ...
const paginasPrivadas = new Set([
  'cerrar_sesion',
  'consultar_perfil',
  'mis_matriculas',
  'perfil'
]);

// El router común sirve muchos HTML; este callback protege solo las páginas privadas.
const router = routerDePaginas('', (req, res, next) => {
  const pagina = req.params.pagina.replace(/\.html$/, '');

  if (paginasPrivadas.has(pagina)) return requireAuth(req, res, next);
  if (pagina === 'administracion' || pagina === 'menu_inicio_admin') {
    return requireAdmin(req, res, next);
  }
  if (pagina === 'menu_inicio_alumno') return requireRole('alumno')(req, res, next);

  return next();
});

// Página de inicio
router.get('/', (req, res) => {
  res.sendFile('menu_inicio.html', { root: VIEWS });
});

export default router;