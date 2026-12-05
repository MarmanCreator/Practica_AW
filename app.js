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

if (!sessionSecret || sessionSecret.length < 32) {
  throw new Error('SESSION_SECRET debe estar configurado con al menos 32 caracteres en .env.');
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC = path.join(__dirname, 'public');

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookie,
    maxAge: 8 * 60 * 60 * 1000
  }
}));

app.use(express.static(PUBLIC));
app.use('/public', express.static(PUBLIC));

app.use((req, res, next) => {
  res.locals.migas = crearMigas(req.path);
  next();
});

app.use('/crud', requireAdmin, crudRouter);              
app.use('/gestiones_administrador', requireAdmin, adminRouter);
app.use('/api/cursos', cursosApiRouter);
app.use('/api/docentes', docentesApiRouter);
app.use('/api/aulas', aulasApiRouter);
app.use('/api/usuarios', usuariosApiRouter);
app.use('/api/auth', authRouter);
app.use('/api/matriculas', matriculasApiRouter);
app.use('/api/contacto', contactoApiRouter);
app.use('/', publicasRouter);                           

app.use((req, res) => {
  res.status(404).send('404 - Página no encontrada');
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Error interno del servidor');
});

app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});