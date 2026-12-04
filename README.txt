CFORMA - APLICACIONES WEB
=========================

Aplicacion web de gestion de un centro de formacion, desarrollada con Node.js,
Express, EJS y MariaDB. Permite consultar cursos, docentes y aulas; gestionar
cuentas y cursos segun el rol; y realizar matriculas de alumnos.

REQUISITOS
----------

- Node.js 20.6 o posterior.
- npm (incluido con Node.js).
- MariaDB y un cliente para importar scripts SQL, como phpMyAdmin o mariadb.
- Un navegador web actualizado.

INSTALACION
-----------

1. Descarga o descomprime el proyecto en una carpeta local.
2. Desde la raiz del proyecto, instala las dependencias fijadas en el lockfile:

   npm ci

3. Inicia MariaDB y prepara la base de datos siguiendo la seccion siguiente.
4. Crea y configura el archivo .env siguiendo la seccion CONFIGURACION.
5. Inicia la aplicacion con npm start.

PREPARACION DE LA BASE DE DATOS
-------------------------------

Los scripts estan en db/ y deben importarse en este orden, una sola vez sobre
una base de datos nueva:

1. db/aw_practica.sql: crea la base aw_practica y las tablas base.
2. db/aw_datos.sql: carga los datos de demostracion. Requiere el esquema y no
   debe importarse mas de una vez porque utiliza identificadores fijos.
3. db/nuevas_columnas_y_tabla.sql: incorpora las columnas adicionales de
   imagen y la tabla usada por el formulario de contacto.
4. db/nuevos_datos_columnas_faltantes.sql: asigna rutas de imagen a los datos
   de demostracion. Requiere las columnas creadas en el paso anterior.

Se pueden importar los archivos desde phpMyAdmin o ejecutarlos con un cliente
MariaDB. En Windows, estos comandos se ejecutan desde el Simbolo del sistema
(CMD), no desde PowerShell:

   mariadb -u USUARIO_MARIADB -p < db\aw_practica.sql
   mariadb -u USUARIO_MARIADB -p < db\aw_datos.sql
   mariadb -u USUARIO_MARIADB -p < db\nuevas_columnas_y_tabla.sql
   mariadb -u USUARIO_MARIADB -p < db\nuevos_datos_columnas_faltantes.sql

Sustituye USUARIO_MARIADB por un usuario con permisos para crear la base de
datos y modificar sus tablas. El cliente solicitara la contrasena. Si utilizas
phpMyAdmin, selecciona/importa cada archivo en el orden indicado.

Los scripts de datos estan preparados para una instalacion local limpia. No los
vuelvas a importar sobre una base de datos que ya tenga esos registros. Si una
importacion se interrumpe, comprueba el estado de la base de datos antes de
repetirla. Los datos y las contrasenas de ejemplo son exclusivamente para
pruebas locales; no los reutilices en sistemas reales o publicos.

CONFIGURACION
-------------

Crea un archivo llamado .env en la raiz del proyecto con los datos de tu
instalacion MariaDB:

   PORT=3000
   NODE_ENV=development
   SESSION_SECRET=REEMPLAZAR_POR_UN_SECRETO_ALEATORIO_DE_AL_MENOS_32_CARACTERES
   DB_HOST=localhost
   DB_USER=USUARIO_MARIADB
   DB_PASS=CONTRASENA_MARIADB
   DB_NAME=aw_practica

Puedes generar un secreto de sesion aleatorio desde PowerShell:

   node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"

Configura DB_HOST, DB_USER, DB_PASS y DB_NAME de acuerdo con MariaDB. La
aplicacion no inicia si SESSION_SECRET no esta definido o tiene menos de
32 caracteres. No compartas ni incluyas .env en la entrega: esta excluido
mediante .gitignore.

EJECUCION
---------

Inicia el servidor:

   npm start

Para desarrollo, con reinicio automatico al detectar cambios:

   npm run dev

La aplicacion estara disponible en http://localhost:3000, salvo que se haya
configurado otro valor para PORT. Para detenerla, pulsa Ctrl+C en la terminal
donde se esta ejecutando.

FUNCIONALIDADES
---------------

- Catalogo publico de cursos activos, docentes y aulas, con paginas de detalle.
- Registro de alumnos e inicio/cierre de sesion.
- Consulta y actualizacion del perfil del usuario autenticado.
- Matriculacion de alumnos en cursos activos, consulta de sus matriculas,
  cancelacion y reactivacion sujeta a plazas disponibles.
- Gestion administrativa de cursos, aulas, docentes y usuarios.
- Formulario de contacto y preferencias de accesibilidad.

El acceso a las operaciones administrativas se controla en el servidor. Las
cuentas creadas desde el formulario de registro tienen rol alumno; los
usuarios de ejemplo incluyen cuentas administrativas para pruebas locales.
Consulta db/aw_datos.sql para ver los registros de demostracion. En el primer
inicio de sesion valido, las contrasenas de demostracion en texto claro se
actualizan a hashes scrypt.

ESTRUCTURA DEL PROYECTO
-----------------------

- app.js: configuracion e inicio de Express.
- routes/: rutas de paginas, API y middleware de autenticacion/autorizacion.
- services/: validacion de reglas de negocio y acceso a datos.
- db/: conexion MariaDB y scripts de esquema/datos.
- views/: paginas y componentes EJS.
- public/css/, public/js/, public/img/, public/images/: estilos, JavaScript
  del navegador e imagenes estaticas.

SESIONES Y SEGURIDAD
--------------------

Las sesiones se gestionan en el servidor con express-session. La cookie usa
HttpOnly, SameSite=Lax y una duracion de ocho horas. El secreto se obtiene de
.env; el codigo rota el identificador de sesion al iniciar sesion y no devuelve
la contrasena en las respuestas de autenticacion. Las consultas de datos usan
parametros SQL.

La aplicacion utiliza el almacen de sesiones en memoria predeterminado de
express-session, adecuado solo para desarrollo local: las sesiones se pierden
al reiniciar el servidor y este almacen no se recomienda para produccion. Para
un despliegue real se necesita configurar un almacen persistente, HTTPS,
NODE_ENV=production y un SESSION_SECRET propio y seguro.

PRUEBAS
-------

No hay una suite automatizada configurada actualmente. El comando npm test no
ejecuta pruebas; la comprobacion funcional requiere preparar MariaDB e
interactuar con la aplicacion.

PREPARACION DE LA ENTREGA
-------------------------

- Incluye el codigo fuente, los recursos estaticos, los scripts SQL, este
  README.txt y el Manual.pdf solicitado.
- Incluye tambien README.md, que contiene las mismas instrucciones en formato
  Markdown.
- No incluyas node_modules/, .env ni datos/secretos personales.
- Comprueba que los cuatro scripts SQL se ejecutan en el orden documentado y
  que la aplicacion inicia en el entorno de destino.
- Genera el archivo de entrega con el nombre y formato que indique el
  enunciado de la practica.
