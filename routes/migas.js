const inicio = { texto: 'Inicio', href: '/menu_inicio' };
const administracion = { texto: 'Administración', href: '/administracion' };
const actual = (texto) => ({ texto });
const paginaSimple = (texto) => [inicio, actual(texto)];

// Define las migas de pan de las páginas generales y sus jerarquías.
const paginas = new Map([
  ['/', [actual('Inicio')]],
  ['/menu_inicio', [actual('Inicio')]],
  ['/administracion', paginaSimple('Administración')],
  ['/cursos', paginaSimple('Cursos')],
  ['/catalogo_cursos', paginaSimple('Cursos')],
  ['/aulas', paginaSimple('Aulas')],
  ['/docentes', paginaSimple('Docentes')],
  ['/accesibilidad', paginaSimple('Accesibilidad')],
  ['/form_accesibilidad', [inicio, actual('Formulario de accesibilidad')]],
  ['/detalle_curso', [inicio, { texto: 'Cursos', href: '/cursos' }, actual('Detalle del curso')]],
  ['/detalle_aula', [inicio, { texto: 'Aulas', href: '/aulas' }, actual('Detalle del aula')]],
  ['/detalle_docente', [inicio, { texto: 'Docentes', href: '/docentes' }, actual('Detalle del docente')]],
  ['/detalle_usuario', [inicio, administracion, { texto: 'Gestión de usuarios', href: '/gestiones_administrador/gestion_usuarios' }, actual('Detalle del usuario')]],
  ['/detalle_matricula', paginaSimple('Detalle de matrícula')],
  ['/registro', paginaSimple('Registro')],
  ['/inicio_sesion', paginaSimple('Inicio de sesión')],
  ['/formulario_contacto', paginaSimple('Formulario de contacto')],
  ['/mis_matriculas', paginaSimple('Mis matrículas')],
  ['/perfil', paginaSimple('Perfil')],
  ['/consultar_perfil', [inicio, { texto: 'Perfil', href: '/perfil' }, actual('Consultar perfil')]],
  ['/cerrar_sesion', [inicio, { texto: 'Perfil', href: '/perfil' }, actual('Cerrar sesión')]]
]);

const secciones = {
  aulas: { texto: 'Gestión de aulas', href: '/gestiones_administrador/gestion_aulas' },
  cursos: { texto: 'Gestión de cursos', href: '/gestiones_administrador/gestion_cursos' },
  docentes: { texto: 'Gestión de docentes', href: '/gestiones_administrador/gestion_docentes' },
  matriculas: { texto: 'Gestión de matrículas', href: '/gestiones_administrador/gestion_matriculas' },
  usuarios: { texto: 'Gestión de usuarios', href: '/gestiones_administrador/gestion_usuarios' }
};

// Relaciona las vistas administrativas con su etiqueta visible.
const paginasGestion = new Map([
  ['/gestiones_administrador/gestion_aulas', secciones.aulas.texto],
  ['/gestiones_administrador/gestion_cursos', secciones.cursos.texto],
  ['/gestiones_administrador/gestion_docentes', secciones.docentes.texto],
  ['/gestiones_administrador/gestion_matriculas', secciones.matriculas.texto],
  ['/gestiones_administrador/gestion_usuarios', secciones.usuarios.texto],
  ['/gestiones_administrador/estadisticas', 'Estadísticas'],
  ['/gestiones_administrador/importacion_datos', 'Importación de datos']
]);

const paginasCrud = {
  '/crud/activar_usuario': { seccion: 'usuarios', texto: 'Activar usuario' },
  '/crud/desactivar_usuario': { seccion: 'usuarios', texto: 'Desactivar usuario' },
  '/crud/modificar_usuario': { seccion: 'usuarios', texto: 'Modificar usuario' },
  '/crud/anyadir_aula': { seccion: 'aulas', texto: 'Añadir aula' },
  '/crud/eliminar_aula': { seccion: 'aulas', texto: 'Eliminar aula' },
  '/crud/modificar_aula': { seccion: 'aulas', texto: 'Modificar aula' },
  '/crud/anyadir_curso': { seccion: 'cursos', texto: 'Añadir curso' },
  '/crud/eliminar_curso': { seccion: 'cursos', texto: 'Eliminar curso' },
  '/crud/modificar_curso': { seccion: 'cursos', texto: 'Modificar curso' },
  '/crud/anyadir_docente': { seccion: 'docentes', texto: 'Añadir docente' },
  '/crud/eliminar_docente': { seccion: 'docentes', texto: 'Eliminar docente' },
  '/crud/modificar_docente': { seccion: 'docentes', texto: 'Modificar docente' },
  '/crud/anyadir_matricula': { seccion: 'matriculas', texto: 'Añadir matrícula' },
  '/crud/eliminar_matricula': { seccion: 'matriculas', texto: 'Eliminar matrícula' },
  '/crud/modificar_matricula': { seccion: 'matriculas', texto: 'Modificar matrícula' }
};

// Genera la navegación contextual para páginas públicas, de gestión y formularios CRUD.
export function crearMigas(ruta) {
  if (paginas.has(ruta)) return paginas.get(ruta);

  if (paginasGestion.has(ruta)) {
    return [inicio, administracion, actual(paginasGestion.get(ruta))];
  }

  const paginaCrud = paginasCrud[ruta];
  if (paginaCrud) {
    return [inicio, administracion, secciones[paginaCrud.seccion], actual(paginaCrud.texto)];
  }

  return [];
}
