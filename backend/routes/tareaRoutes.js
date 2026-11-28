const express = require('express');
const { listar, obtener, crear, actualizar, eliminar, resumen } = require('../controllers/tareaController');
const { verificarToken } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(verificarToken);

router.get('/resumen', resumen);
router.get('/', listar);
router.get('/:id', obtener);
router.post('/', crear);
router.put('/:id', actualizar);
router.delete('/:id', eliminar);

module.exports = router;
