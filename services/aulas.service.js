import { query } from '../db/mariadb.js';

export async function listarAulas() {
    const sql = `
        SELECT id_aula, nombre, edificio, planta, capacidad, equipamiento, imagen
        FROM aulas
        WHERE estado = 'activa'
        ORDER BY id_aula
    `;
    return await query(sql);
}
