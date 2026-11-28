Desde la raiz del proyecto, estos son los comandos utilizados:

npm init -y

npm init -y crea el archivo package.json y genera package-lock.json al instalar o inicializar las dependencias necesarias.

El archivo app.js contiene el punto de entrada del backend:


Para ejecutar el backend, desde la raíz del proyecto:

npm start

## Sesiones de usuario

El inicio de sesión usa una cookie `httpOnly` y sesiones guardadas en el servidor. Añade a `.env` una variable `SESSION_SECRET` con al menos 32 caracteres aleatorios. Puedes generar un valor desde PowerShell con:

```powershell
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

La aplicación usa el almacén de memoria predeterminado de `express-session`, por lo que las sesiones se borran al reiniciar el servidor. Es adecuado para desarrollo local; para producción se necesita un almacén persistente externo. No requiere modificar el esquema de MariaDB. En producción, configura también `NODE_ENV=production` para que la cookie requiera HTTPS.

