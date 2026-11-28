const jwt = require('jsonwebtoken');
const { estaRevocado } = require('../utils/tokenStore');
const { noAutorizado, prohibido } = require('../utils/errors');

const verificarToken = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [esquema, token] = header.split(' ');

  if (esquema !== 'Bearer' || !token) {
    return next(noAutorizado('Token no proporcionado'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    if (estaRevocado(payload.jti)) {
      return next(noAutorizado('La sesión fue cerrada. Inicia sesión de nuevo.'));
    }

    req.usuario = {
      id: payload.id,
      rol: payload.rol,
      nombre: payload.nombre,
      correo: payload.correo,
      jti: payload.jti,
      exp: payload.exp
    };

    return next();
  } catch (error) {
    return next(noAutorizado('Token inválido o expirado'));
  }
};

const verificarRol = (...rolesPermitidos) => (req, res, next) => {
  if (!req.usuario) {
    return next(noAutorizado());
  }

  if (!rolesPermitidos.includes(req.usuario.rol)) {
    return next(prohibido());
  }

  return next();
};

module.exports = { verificarToken, verificarRol };
