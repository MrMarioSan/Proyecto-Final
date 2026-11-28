const express = require('express');
const { listarUsuarios, actualizarRol } = require('../controllers/usuarioController');
const { verificarToken, verificarRol } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(verificarToken, verificarRol('admin'));

router.get('/', listarUsuarios);
router.patch('/:id/rol', actualizarRol);

module.exports = router;
