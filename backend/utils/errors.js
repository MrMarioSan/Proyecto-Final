class ApiError extends Error {
  constructor(estado, mensaje, codigo = 'ERROR', detalles = null) {
    super(mensaje);
    this.estado = estado;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

const badRequest = (mensaje, detalles) => new ApiError(400, mensaje, 'SOLICITUD_INVALIDA', detalles);
const noAutorizado = (mensaje = 'No autenticado') => new ApiError(401, mensaje, 'NO_AUTENTICADO');
const prohibido = (mensaje = 'No tienes permisos para esta operación') => new ApiError(403, mensaje, 'PROHIBIDO');
const noEncontrado = (mensaje = 'Recurso no encontrado') => new ApiError(404, mensaje, 'NO_ENCONTRADO');
const conflicto = (mensaje) => new ApiError(409, mensaje, 'CONFLICTO');

module.exports = { ApiError, badRequest, noAutorizado, prohibido, noEncontrado, conflicto };
