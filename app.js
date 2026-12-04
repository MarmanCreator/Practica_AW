import express from 'express';
import session from 'express-session';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import publicasRouter from './routes/publicas.routes.js';
import crudRouter from './routes/crud.routes.js';
import adminRouter from './routes/admin.routes.js';
import cursosApiRouter from './routes/cursos.routes.js';
import aulasApiRouter from './routes/aulas.routes.js';
import authRouter from './routes/auth.routes.js';
import { requireAdmin } from './routes/auth.middleware.js';
import docentesApiRouter from './routes/docentes.routes.js';
import matriculasApiRouter from './routes/matriculas.routes.js';
import usuariosApiRouter from './routes/usuarios.routes.js';
import contactoApiRouter from './routes/contacto.routes.js';
import { crearMigas } from './routes/migas.js';


const app = express();
const PORT = process.env.PORT || 3000;
const sessionSecret = process.env.SESSION_SECRET;
const secureCookie = process.env.NODE_ENV === 'production';

// Se detiene el arranque si falta el secreto, en vez de iniciar sesiones con una clave débil.
if (!sessionSecret || sessionSecret.length < 32) {
  throw new Error('SESSION_SECRET debe estar configurado con al menos 32 caracteres en .env.');
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC = path.join(__dirname, 'public');

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// ---------- Middlewares ----------
app.use((req, res, next) => {
  // Registra el método y la ruta para facilitar el seguimiento de las peticiones.
  console.log(req.method, req.url);
  next();
});
// Decodifica formularios y JSON antes de que los reciban las rutas.
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// express-session asocia una cookie del navegador con datos guardados en el servidor.
// El secreto se lee de .env y no debe guardarse en el repositorio.
// Al no configurar un store, las sesiones viven en memoria y se pierden al reiniciar.
app.use(session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    // JavaScript del navegador no puede leer la cookie; SameSite limita envíos externos.
    httpOnly: true,
    sameSite: 'lax',
    // En local suele ser HTTP; en producción la cookie solo se envía por HTTPS.
    secure: secureCookie,
    // La cookie y la sesión caducan tras ocho horas.
    maxAge: 8 * 60 * 60 * 1000
  }
}));

// Recursos estáticos: /css/..., /js/..., /images/...
app.use(express.static(PUBLIC));
// TRANSITORIO: por si algún HTML todavía usa ../public/...
app.use('/public', express.static(PUBLIC));

app.use((req, res, next) => {
  // Expone migas de pan calculadas para la ruta actual a las plantillas EJS.
  res.locals.migas = crearMigas(req.path);
  next();
});

// ---------- Routers ----------
// Estos middlewares protegen en el servidor todas las páginas de administración y CRUD.
app.use('/crud', requireAdmin, crudRouter);              // /crud/anyadir_curso
app.use('/gestiones_administrador', requireAdmin, adminRouter);
app.use('/api/cursos', cursosApiRouter);
app.use('/api/docentes', docentesApiRouter);
app.use('/api/aulas', aulasApiRouter);
app.use('/api/usuarios', usuariosApiRouter);
app.use('/api/auth', authRouter);
app.use('/api/matriculas', matriculasApiRouter);
app.use('/api/contacto', contactoApiRouter);
app.use('/', publicasRouter);                           // /  y  /aulas, /catalogo_cursos...

// ---------- 404 y errores (siempre al final) ----------
// Responde a rutas que no han sido atendidas por ninguno de los routers.
app.use((req, res) => {
  res.status(404).send('404 - Página no encontrada');
});

// Evita exponer detalles internos de los errores al cliente.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Error interno del servidor');
});

// Inicia el servidor en el puerto configurado o en el puerto local predeterminado.
app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});