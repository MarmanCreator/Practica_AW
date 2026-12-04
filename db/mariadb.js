/*Se encarga de abrir el pool de conexiones leyendo las credenciales de tu .env y liberar cada conexión al terminar*/
import mariadb from 'mariadb';

// El pool reutiliza conexiones y obtiene sus credenciales de la configuración del entorno.
const pool = mariadb.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    connectionLimit: 10
});

// Ejecuta una consulta con parámetros y devuelve la conexión al pool incluso si falla.
export async function query(sql, params = []) {
    let conn;
    try {
        conn = await pool.getConnection();
        return await conn.query(sql, params);
    } finally {
        if (conn) conn.release();
    }
}

// Permite obtener una conexión dedicada para ejecutar transacciones (BEGIN / COMMIT / ROLLBACK)
// El llamador debe liberar esta conexión al terminar la transacción.
export async function getConnection() {
    return await pool.getConnection();
} 