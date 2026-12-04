import { routerDePaginas } from './paginas.js';

// Reutiliza el enrutador de vistas para las páginas de operaciones CRUD.
// Páginas de views/crud/  ->  /crud/anyadir_curso, /crud/modificar_aula ...
export default routerDePaginas('crud');