import { Router } from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const VIEWS = path.join(__dirname, '..', 'views');

export function routerDePaginas(subcarpeta = '', autorizar = (req, res, next) => next()) {
  const router = Router();
  const raiz = path.join(VIEWS, subcarpeta);

  router.get('/:pagina', (req, res, next) => {
    const nombre = req.params.pagina;

    if (!/^[\w-]+$/.test(nombre)) return next('route');

    const vistaEjs = path.join(raiz, `${nombre}.ejs`);
    if (!existsSync(vistaEjs)) return next('route');

    res.locals.vistaPagina = vistaEjs;
    return next();
  }, autorizar, (req, res) => {
    return res.render(res.locals.vistaPagina, { usuario: req.session?.usuario ?? null });
  });

  return router;
}