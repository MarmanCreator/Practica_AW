import { Router } from 'express';
import { listarDocentes } from '../services/docentes.service.js';

const router = Router();

// Esta ruta '/' se convertirá en '/api/docentes' al montarla en app.js
router.get('/', async (req, res) => {
    try {
        const docentes = await listarDocentes();
        res.status(200).json(docentes);
    } catch (err) {
        console.error('Error al consultar docentes:', err);
        res.status(500).json({ error: 'Error interno al obtener los docentes' });
    }
});

export default router;