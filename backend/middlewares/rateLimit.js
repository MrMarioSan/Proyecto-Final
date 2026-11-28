const { ApiError } = require('../utils/errors');

const crearLimitador = ({ maxIntentos = 10, ventanaMs = 15 * 60 * 1000 } = {}) => {
  const intentos = new Map();

  return (req, res, next) => {
    const clave = `${req.ip}|${String(req.body?.correo || '').toLowerCase()}`;
    const ahora = Date.now();
    const registro = intentos.get(clave);

    if (!registro || ahora > registro.reinicio) {
      intentos.set(clave, { conteo: 1, reinicio: ahora + ventanaMs });
      return next();
    }

    registro.conteo += 1;

    if (registro.conteo > maxIntentos) {
      const segundos = Math.ceil((registro.reinicio - ahora) / 1000);
      res.set('Retry-After', String(segundos));
      return next(
        new ApiError(429, `Demasiados intentos. Espera ${segundos} segundos.`, 'DEMASIADOS_INTENTOS')
      );
    }

    return next();
  };
};

module.exports = { crearLimitador };
