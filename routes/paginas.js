import { Router } from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const VIEWS = path.join(__dirname, '..', 'views');

// Construye rutas de vistas reutilizables para páginas públicas y administrativas.
// Crea un Router que renderiza vistas EJS de una carpeta de views/.
export function routerDePaginas(subcarpeta = '', autorizar = (req, res, next) => next()) {
  const router = Router();
  const raiz = path.join(VIEWS, subcarpeta);

  // La autorización se ejecuta antes de renderizar la vista solicitada.
  // Solo se renderizan archivos existentes con un nombre de página seguro.
  router.get('/:pagina', autorizar, (req, res, next) => {
    const nombre = req.params.pagina;

    // Solo letras, números, guion y guion bajo: evita rutas raras (../ etc.)
    if (!/^[\w-]+$/.test(nombre)) return next();

    const vistaEjs = path.join(raiz, `${nombre}.ejs`);
    if (!existsSync(vistaEjs)) return next();

    return res.render(vistaEjs, { usuario: req.session?.usuario ?? null });
  });

  return router;
}