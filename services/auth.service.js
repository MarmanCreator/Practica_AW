import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { query } from '../db/mariadb.js';

const scrypt = promisify(scryptCallback);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NOMBRE_REGEX = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;

// Valida y registra una cuenta de alumno con la contraseña almacenada como hash.
export async function registrarUsuario(datos) {
    // La validación también se hace en servidor: no se confía solo en el formulario.
    const usuario = validarRegistro(datos);
    const passwordHash = await hashPassword(usuario.password);

    try {
        // La contraseña se guarda como hash y los valores van parametrizados.
        const resultado = await query(
            `INSERT INTO usuarios (nombre, email, password, imagen, rol, activo)
            VALUES (?, ?, ?, '', 'alumno', 1)`,
            [usuario.nombre, usuario.email, passwordHash]
        );

        return { id_usuario: Number(resultado.insertId) };
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            throw crearError('Ese correo electrónico ya está registrado.', 409);
        }
        throw error;
    }
}

// Comprueba credenciales y devuelve únicamente los datos públicos de la cuenta activa.
export async function autenticarUsuario(email, password) {
    if (typeof email !== 'string' || typeof password !== 'string' ||
        email.trim() === '' || password === '' || password.length > 128) {
        return null;
    }

    // Se busca por correo y se selecciona la contraseña solo para verificarla en servidor.
    const usuarios = await query(
        `SELECT id_usuario, nombre, email, password, rol, fecha_registro, activo
        FROM usuarios
        WHERE LOWER(email) = LOWER(?)
        LIMIT 1`,
        [email.trim()]
    );
    const usuario = usuarios[0];
    if (!usuario || Number(usuario.activo) !== 1) return null;

    const esHash = usuario.password.startsWith('scrypt$');
    const passwordValida = esHash
        ? await verifyPassword(password, usuario.password)
        : compararTextoConstante(password, usuario.password);
    if (!passwordValida) return null;

    // Compatibilidad temporal: si una cuenta antigua tenía texto plano, se convierte a hash
    // después de verificar correctamente su contraseña.
    if (!esHash) {
        await query(
            'UPDATE usuarios SET password = ? WHERE id_usuario = ?',
            [await hashPassword(password), usuario.id_usuario]
        );
    }

    return {
        id_usuario: Number(usuario.id_usuario),
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        fecha_registro: usuario.fecha_registro,
        activo: Number(usuario.activo)
    };
}

// Obtiene el perfil actual y rechaza cuentas inexistentes o desactivadas.
export async function obtenerPerfilUsuario(idUsuario) {
    const usuarios = await query(
        `SELECT id_usuario, nombre, email, rol, fecha_registro, activo, imagen
        FROM usuarios
        WHERE id_usuario = ?
        LIMIT 1`,
        [idUsuario]
    );
    const usuario = usuarios[0];
    if (!usuario || Number(usuario.activo) !== 1) {
        throw crearError('La cuenta no está disponible.', 403);
    }

    return usuarioPublico(usuario);
}

// Valida los cambios de perfil, verifica la contraseña actual y guarda las modificaciones.
export async function actualizarPerfilUsuario(idUsuario, datos) {
    const cambios = validarCambiosPerfil(datos);
    const usuarios = await query(
        `SELECT id_usuario, password, rol, fecha_registro, activo
        FROM usuarios
        WHERE id_usuario = ?
        LIMIT 1`,
        [idUsuario]
    );
    const usuario = usuarios[0];
    if (!usuario || Number(usuario.activo) !== 1) {
        throw crearError('La cuenta no está disponible.', 403);
    }

    const passwordEsHash = usuario.password.startsWith('scrypt$');
    const passwordActualValida = passwordEsHash
        ? await verifyPassword(cambios.password_actual, usuario.password)
        : compararTextoConstante(cambios.password_actual, usuario.password);
    if (!passwordActualValida) {
        throw crearError('La contraseña actual no es correcta.', 401);
    }

    const passwordHash = cambios.password_nueva
        ? await hashPassword(cambios.password_nueva)
        : passwordEsHash
            ? usuario.password
            : await hashPassword(cambios.password_actual);

    try {
        await query(
            `UPDATE usuarios
            SET nombre = ?, email = ?, password = ?
            WHERE id_usuario = ? AND activo = 1`,
            [cambios.nombre, cambios.email, passwordHash, idUsuario]
        );
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            throw crearError('Ese correo electrónico ya está registrado.', 409);
        }
        throw error;
    }

    return await obtenerPerfilUsuario(idUsuario);
}

// Normaliza los datos de alta y aplica las reglas de nombre, correo y contraseña.
function validarRegistro(datos) {
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
        throw crearError('Los datos del registro no son válidos.', 400);
    }

    const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
    const email = typeof datos.email === 'string'
        ? datos.email.trim().toLowerCase()
        : '';
    const password = datos.password;

    // Estas reglas protegen también la API si alguien evita las validaciones del navegador.
    if (!NOMBRE_REGEX.test(nombre) || nombre.length > 100) {
        throw crearError('El nombre solo puede contener letras y espacios y no superar los 100 caracteres.', 400);
    }
    if (!EMAIL_REGEX.test(email) || email.length > 150) {
        throw crearError('El correo electrónico no es válido.', 400);
    }
    if (typeof password !== 'string') {
        throw crearError('La contraseña es obligatoria.', 400);
    }
    if (password.length > 128) {
        throw crearError('La contraseña no puede superar los 128 caracteres.', 400);
    }
    validarFortalezaContrasena(password, 'La contraseña');

    return { nombre, email, password };
}

// Comprueba la forma del formulario y las reglas aplicables a los cambios del perfil.
function validarCambiosPerfil(datos) {
    if (!datos || typeof datos !== 'object' || Array.isArray(datos) ||
        typeof datos.nombre !== 'string' ||
        typeof datos.email !== 'string' ||
        typeof datos.password_actual !== 'string' ||
        typeof datos.password_nueva !== 'string' ||
        typeof datos.confirmar_password !== 'string') {
        throw crearError('Los datos del perfil no son válidos.', 400);
    }

    const nombre = datos.nombre.trim();
    const email = datos.email.trim().toLowerCase();
    const passwordActual = datos.password_actual;
    const passwordNueva = datos.password_nueva;

    if (!NOMBRE_REGEX.test(nombre) || nombre.length > 100) {
        throw crearError('El nombre solo puede contener letras y espacios y no superar los 100 caracteres.', 400);
    }
    if (!EMAIL_REGEX.test(email) || email.length > 150) {
        throw crearError('El correo electrónico no es válido.', 400);
    }
    if (passwordActual.length === 0 || passwordActual.length > 128) {
        throw crearError('Debes introducir tu contraseña actual.', 400);
    }
    if (passwordNueva.length > 128) {
        throw crearError('La nueva contraseña no puede superar los 128 caracteres.', 400);
    }
    if (passwordNueva.length > 0) {
        validarFortalezaContrasena(passwordNueva, 'La nueva contraseña');
    }
    if (passwordNueva !== datos.confirmar_password) {
        throw crearError('La nueva contraseña y su confirmación no coinciden.', 400);
    }

    return {
        nombre,
        email,
        password_actual: passwordActual,
        password_nueva: passwordNueva
    };
}

// Reúne los requisitos de robustez de contraseña para registro y actualización.
function validarFortalezaContrasena(password, etiqueta) {
    const faltantes = [];
    if (password.length < 8) faltantes.push('al menos 8 caracteres');
    if (!/\p{Lu}/u.test(password)) faltantes.push('una mayúscula');
    if (!/[0-9]/.test(password)) faltantes.push('un número');
    if (!/[^\p{L}\p{N}\s]/u.test(password)) faltantes.push('un carácter especial');

    if (faltantes.length > 0) {
        throw crearError(`${etiqueta} debe incluir: ${faltantes.join(', ')}.`, 400);
    }
}

// Deriva un hash con sal aleatoria para no persistir la contraseña original.
async function hashPassword(password) {
    // Cada contraseña obtiene una sal aleatoria; no se almacena la contraseña original.
    const salt = randomBytes(16);
    const derivedKey = await scrypt(password, salt, 64);
    return `scrypt$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

// Verifica estructura y contenido del hash usando una comparación de tiempo constante.
async function verifyPassword(password, storedHash) {
    const partes = storedHash.split('$');
    if (partes.length !== 3 ||
        !/^[a-f\d]{32}$/i.test(partes[1]) ||
        !/^[a-f\d]{128}$/i.test(partes[2])) {
        return false;
    }

    const salt = Buffer.from(partes[1], 'hex');
    const expectedKey = Buffer.from(partes[2], 'hex');
    const actualKey = await scrypt(password, salt, expectedKey.length);
    // timingSafeEqual evita comparar hashes con una salida temprana por diferencias.
    return timingSafeEqual(expectedKey, actualKey);
}

// Mantiene una comparación de tiempo constante durante la migración de claves antiguas.
function compararTextoConstante(password, storedPassword) {
    const passwordBuffer = Buffer.from(password, 'utf8');
    const storedBuffer = Buffer.from(storedPassword, 'utf8');
    return passwordBuffer.length === storedBuffer.length &&
        timingSafeEqual(passwordBuffer, storedBuffer);
}

// Construye la representación de usuario que puede exponerse a la aplicación cliente.
function usuarioPublico(usuario) {
    return {
        id_usuario: Number(usuario.id_usuario),
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        fecha_registro: usuario.fecha_registro,
        activo: Number(usuario.activo),
        imagen: usuario.imagen
    };
}

// Crea errores de autenticación o validación con su código de respuesta HTTP.
function crearError(mensaje, statusCode) {
    const error = new Error(mensaje);
    error.statusCode = statusCode;
    return error;
}
