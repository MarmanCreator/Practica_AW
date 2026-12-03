# Practica AW

Aplicacion web desarrollada con Node.js, Express, EJS y MariaDB.

## Requisitos

- Node.js 20.6 o superior.
- MariaDB instalado y en ejecucion.
- Una base de datos MariaDB creada con el esquema oficial de la practica.

## Instalacion

Desde la carpeta raiz del proyecto, instala las dependencias:

```powershell
npm install
```

## Configuracion

Crea un archivo `.env` en la raiz del proyecto. La aplicacion lee las variables
de ese archivo al ejecutar `npm start` o `npm run dev`.

```dotenv
PORT=3000
SESSION_SECRET=REEMPLAZAR_POR_UN_SECRETO_ALEATORIO_DE_AL_MENOS_32_CARACTERES
NODE_ENV=development
DB_HOST=localhost
DB_USER=USUARIO_MARIADB
DB_PASS=CONTRASENA_MARIADB
DB_NAME=aw_practica
```

Genera un secreto de sesion aleatorio en PowerShell con:

```powershell
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

Sustituye los valores de ejemplo por los de tu instalacion local. No compartas
ni subas el archivo `.env`: esta excluido del repositorio mediante `.gitignore`.
La aplicacion no inicia si `SESSION_SECRET` falta o tiene menos de 32 caracteres.

## Base de datos

Los scripts de inicializacion estan en `db/`:

1. Inicia MariaDB.
2. Importa `db/aw_practica.sql`. Este script crea y selecciona la base de datos
   `aw_practica` y sus tablas oficiales.
3. Importa `db/aw_datos.sql` para cargar los datos de demostracion. Debe
   ejecutarse despues del esquema y solo una vez en una base de datos nueva,
   porque inserta identificadores fijos.
4. Configura `DB_HOST`, `DB_USER`, `DB_PASS` y `DB_NAME=aw_practica` en `.env`.
5. Comprueba que el usuario de MariaDB tenga permisos sobre `aw_practica`.

Puedes importar ambos archivos desde la opcion **Importar** de phpMyAdmin o
con un cliente MariaDB. No cambies los nombres, campos o relaciones definidos
en el esquema oficial ni anadas tablas adicionales.

La conexion de la aplicacion se configura en `db/mariadb.js`. El registro web
solo crea cuentas con rol `alumno`; las cuentas `admin` se crean directamente
en la base de datos. `db/aw_datos.sql` incluye cuentas de demostracion para el
entorno local. Sus credenciales son unicamente para la practica: no las uses
en sistemas publicos ni las reutilices. El script de datos esta pensado para
una instalacion local nueva y contiene contrasenas de demostracion en texto
claro, tal como indica el propio archivo.

Cuando una de esas cuentas inicia sesion correctamente, la aplicacion migra
su contrasena a un hash scrypt.

## Ejecucion

Inicia la aplicacion:

```powershell
npm start
```

Para desarrollo, con reinicio automatico al cambiar archivos:

```powershell
npm run dev
```

Por defecto, la aplicacion queda disponible en `http://localhost:3000`. Si se
define `PORT` en `.env`, se utilizara ese puerto.

## Vistas EJS

Express busca las vistas en `views/` y usa EJS como motor de plantillas. Para
renderizar una vista `.ejs` desde una ruta:

```js
res.render('nombre-de-vista', { titulo: 'Mi pagina' });
```

Por ejemplo, `views/catalogo_cursos.ejs` se sirve desde `/catalogo_cursos`.
Para incluir el parcial de cabecera existente desde una vista:

```ejs
<%- include('partials/header', { titulo: 'Inicio', usuario: null }) %>
```

## Sesiones

Las sesiones se gestionan en el servidor mediante `express-session`. La cookie
usa `httpOnly`, `SameSite=Lax` y una duracion de ocho horas. Se utiliza el
almacen de memoria predeterminado, que es adecuado solo para desarrollo local:
las sesiones se pierden al reiniciar el servidor y no se recomienda ese almacen
para produccion.

En produccion configura `NODE_ENV=production` y sirve la aplicacion mediante
HTTPS para que la cookie requiera una conexion segura. Tambien se necesita
configurar un almacen de sesiones persistente.

## Pruebas

Actualmente no hay una suite de pruebas configurada. El comando `npm test`
termina con un mensaje de que las pruebas no estan definidas.
