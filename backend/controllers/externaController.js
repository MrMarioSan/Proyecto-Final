const { obtenerFeriados } = require('../services/externaService');
const { badRequest } = require('../utils/errors');

const PAISES = [
  { codigo: 'MX', nombre: 'México' },
  { codigo: 'ES', nombre: 'España' },
  { codigo: 'US', nombre: 'Estados Unidos' },
  { codigo: 'CO', nombre: 'Colombia' },
  { codigo: 'AR', nombre: 'Argentina' },
  { codigo: 'CL', nombre: 'Chile' },
  { codigo: 'PE', nombre: 'Perú' },
  { codigo: 'BR', nombre: 'Brasil' }
];

const listarPaises = (req, res) => {
  res.json({ datos: PAISES, fuente: 'Nager.Date' });
};

const feriados = async (req, res, next) => {
  try {
    const anioActual = new Date().getFullYear();
    const anio = req.query.anio === undefined ? anioActual : Number(req.query.anio);
    const pais = String(req.query.pais || 'MX').toUpperCase();

    if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
      return next(badRequest('El año debe ser un número entero entre 2000 y 2100.'));
    }

    if (!/^[A-Z]{2}$/.test(pais)) {
      return next(badRequest('El país debe ser un código ISO de dos letras (ej. MX).'));
    }

    const resultado = await obtenerFeriados(anio, pais);
    return res.json(resultado);
  } catch (error) {
    return next(error);
  }
};

module.exports = { listarPaises, feriados };
