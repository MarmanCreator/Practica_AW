//Es la única que "habla SQL" con la base de datos. No sabe nada de peticiones HTTP ni de navegadores; 
// solo ejecuta la consulta usando db/mariadb.js y devuelve las filas.

//A diferencia de cursos, aquí no necesitamos ningún JOIN porque toda la información del docente está 
// en su propia tabla. Solo filtramos con WHERE activo = TRUE para no mostrar docentes dados de baja.

import { query } from '../db/mariadb.js';

// Consulta todos los docentes activos ordenados por su ID
export async function listarDocentes() {
    const sql = `
        SELECT
            id_docente,
            nombre,
            email,
            especialidad,
            telefono,
            foto,
            activo
        FROM docentes
        WHERE activo = TRUE
        ORDER BY id_docente
    `;
    return await query(sql);
}