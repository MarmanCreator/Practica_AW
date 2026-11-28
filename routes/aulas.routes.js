import { Router } from 'express';
import { listarAulas } from '../services/aulas.service.js';

const router = Router();

router.get('/', async (req, res) => {
    try {
        const aulas = await listarAulas();
        return res.status(200).json(aulas);
    } catch (error) {
        console.error('Error al consultar aulas:', error);
        return res.status(500).json({ error: 'Error interno al obtener las aulas' });
    }
});

export default router;
