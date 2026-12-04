import { query } from '../db/mariadb.js';

// Devuelve las aulas activas en el orden estable de su identificador.
export async function listarAulas() {
    const sql = `
        SELECT id_aula, nombre, edificio, planta, capacidad, equipamiento, imagen
        FROM aulas
        WHERE estado = 'activa'
        ORDER BY id_aula
    `;
    return await query(sql);
}

// Inserta un aula nueva en estado activo con los campos previamente validados.
export async function crearAula(aula) {
    const resultado = await query(`
        INSERT INTO aulas (
            nombre, edificio, planta, capacidad, equipamiento, imagen, estado
        )
        VALUES (?, ?, ?, ?, ?, ?, 'activa')
    `, [
        aula.nombre,
        aula.edificio,
        aula.planta,
        aula.capacidad,
        aula.equipamiento,
        aula.imagen
    ]);

    return { id_aula: Number(resultado.insertId) };
}

// Actualiza solo los campos proporcionados y limita el cambio a aulas activas.
export async function modificarAula(idAula, cambios) {
    const aulas = await query(
        "SELECT id_aula FROM aulas WHERE id_aula = ? AND estado = 'activa' LIMIT 1",
        [idAula]
    );
    if (aulas.length === 0) return false;

    const camposActualizables = [
        'nombre',
        'edificio',
        'planta',
        'capacidad',
        'equipamiento',
        'imagen'
    ];
    const campos = camposActualizables.filter(campo =>
        Object.prototype.hasOwnProperty.call(cambios, campo)
    );
    const asignaciones = campos.map(campo => `${campo} = ?`);
    const valores = campos.map(campo => cambios[campo]);

    await query(
        `UPDATE aulas SET ${asignaciones.join(', ')}
        WHERE id_aula = ? AND estado = 'activa'`,
        [...valores, idAula]
    );

    return true;
}

// Desactiva el aula de forma lógica para conservar sus relaciones históricas.
export async function desactivarAula(idAula) {
    const resultado = await query(
        "UPDATE aulas SET estado = 'inactiva' WHERE id_aula = ? AND estado = 'activa'",
        [idAula]
    );

    return Number(resultado.affectedRows) > 0;
}
