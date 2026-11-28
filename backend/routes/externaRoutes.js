const express = require('express');
const { listarPaises, feriados } = require('../controllers/externaController');
const { verificarToken } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/paises', listarPaises);
router.get('/feriados', verificarToken, feriados);

module.exports = router;
