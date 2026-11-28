const express = require('express');
const { register, login, logout, perfil } = require('../controllers/authController');
const { verificarToken } = require('../middlewares/authMiddleware');
const { crearLimitador } = require('../middlewares/rateLimit');

const router = express.Router();

const limitadorLogin = crearLimitador({ maxIntentos: 10, ventanaMs: 15 * 60 * 1000 });
const limitadorRegistro = crearLimitador({ maxIntentos: 20, ventanaMs: 15 * 60 * 1000 });

router.post('/register', limitadorRegistro, register);
router.post('/login', limitadorLogin, login);
router.post('/logout', verificarToken, logout);
router.get('/perfil', verificarToken, perfil);

module.exports = router;
