import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { query } from '../db/mariadb.js';

const scrypt = promisify(scryptCallback);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NOMBRE_REGEX = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;

export async function registrarUsuario(datos) {
    // La validación también se hace en servidor: no se confía solo en el formulario.
    const usuario = validarRegistro(datos);
    const passwordHash = await hashPassword(usuario.password);

    try {
        // La contraseña se guarda como hash y los valores van parametrizados.
        const resultado = await query(
            `INSERT INTO usuarios (nombre, email, password, rol, activo)
            VALUES (?, ?, ?, 'alumno', 1)`,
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
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
        throw crearError('La contraseña debe tener entre 8 y 128 caracteres.', 400);
    }

    return { nombre, email, password };
}

async function hashPassword(password) {
    // Cada contraseña obtiene una sal aleatoria; no se almacena la contraseña original.
    const salt = randomBytes(16);
    const derivedKey = await scrypt(password, salt, 64);
    return `scrypt$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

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

function compararTextoConstante(password, storedPassword) {
    const passwordBuffer = Buffer.from(password, 'utf8');
    const storedBuffer = Buffer.from(storedPassword, 'utf8');
    return passwordBuffer.length === storedBuffer.length &&
        timingSafeEqual(passwordBuffer, storedBuffer);
}

function crearError(mensaje, statusCode) {
    const error = new Error(mensaje);
    error.statusCode = statusCode;
    return error;
}
