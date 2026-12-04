import { query } from '../db/mariadb.js';

// Guarda los datos ya validados de contacto y devuelve el identificador generado.
export async function guardarConsultaContacto(consulta) {
    const resultado = await query(`
        INSERT INTO consultas_contacto (
            nombre,
            email,
            telefono,
            motivo_contacto,
            asunto,
            mensaje
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `, [
        consulta.nombre,
        consulta.email,
        consulta.telefono,
        consulta.motivo,
        consulta.asunto,
        consulta.mensaje
    ]);

    return Number(resultado.insertId);
}
