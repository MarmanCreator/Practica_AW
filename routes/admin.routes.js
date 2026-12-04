import { routerDePaginas } from './paginas.js';

// Reutiliza el enrutador de vistas para las pantallas de administración.
// Páginas de views/gestiones_administrador/  ->  /gestiones_administrador/gestion_cursos ...
// requireAdmin se aplica al montar este router en app.js, antes de llegar aquí.
export default routerDePaginas('gestiones_administrador');