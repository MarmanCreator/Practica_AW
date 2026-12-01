# Practica AW

Aplicacion web desarrollada con Node.js, Express, EJS y MariaDB.

## Requisitos

- Node.js 20.6 o superior.
- MariaDB para las funciones que acceden a la base de datos.

## Instalacion y ejecucion

Instala las dependencias desde la raiz del proyecto:

```powershell
npm install
```

Configura `SESSION_SECRET` en un archivo `.env` en la raiz del proyecto. Debe tener al menos 32 caracteres aleatorios. Puedes generar uno en PowerShell con:

```powershell
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

Inicia el servidor con:

```powershell
npm start
```

Para desarrollo, con reinicio automatico al cambiar archivos:

```powershell
npm run dev
```

Por defecto, la aplicacion queda disponible en `http://localhost:3000`.

## Uso de EJS

Express busca las vistas en `views/` y usa EJS como motor de plantillas. Para renderizar una vista `.ejs` desde una ruta:

```js
res.render('nombre-de-vista', { titulo: 'Mi pagina' });
```

Por ejemplo, una vista en `views/nombre-de-vista.ejs` se renderiza con `res.render('nombre-de-vista', datos)`. Para incluir el parcial existente desde una vista EJS:

```ejs
<%- include('partials/header', { titulo: 'Inicio', usuario: null }) %>
```

Las vistas EJS se guardan en `views/` y se renderizan mediante sus rutas sin extension. Por ejemplo, `views/catalogo_cursos.ejs` se sirve desde `/catalogo_cursos`. Las nuevas vistas se pueden renderizar con `res.render()`.

## Sesiones

Las sesiones usan una cookie `httpOnly` y el almacen de memoria predeterminado de `express-session`; por tanto, se pierden al reiniciar el servidor y este almacen es solo adecuado para desarrollo local. En produccion configura `NODE_ENV=production` y sirve la aplicacion mediante HTTPS para que la cookie requiera una conexion segura. Para produccion tambien se necesita un almacen de sesiones persistente.
