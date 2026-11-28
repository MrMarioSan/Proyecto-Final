const { ApiError } = require('../utils/errors');

const manejadorErrores = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ApiError) {
    return res.status(error.estado).json({
      error: true,
      codigo: error.codigo,
      mensaje: error.message,
      ...(error.detalles ? { detalles: error.detalles } : {})
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: true,
      codigo: 'JSON_INVALIDO',
      mensaje: 'El cuerpo de la petición no es un JSON válido.'
    });
  }

  if (error.code === '23505') {
    return res.status(409).json({
      error: true,
      codigo: 'CONFLICTO',
      mensaje: 'El registro ya existe (valor duplicado).'
    });
  }

  console.error('[ERROR]', {
    ruta: req.originalUrl,
    metodo: req.method,
    mensaje: error.message,
    stack: process.env.NODE_ENV === 'production' ? undefined : error.stack
  });

  return res.status(500).json({
    error: true,
    codigo: 'ERROR_INTERNO',
    mensaje: 'Ocurrió un error interno. Intenta de nuevo más tarde.'
  });
};

const noEncontradoHandler = (req, res) => {
  res.status(404).json({
    error: true,
    codigo: 'RUTA_NO_ENCONTRADA',
    mensaje: `La ruta ${req.method} ${req.originalUrl} no existe.`
  });
};

module.exports = { manejadorErrores, noEncontradoHandler };
