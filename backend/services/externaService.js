const { ApiError } = require('../utils/errors');

const BASE_URL = 'https://date.nager.at/api/v3/PublicHolidays';
const TTL_MS = 60 * 60 * 1000;
const MAX_ENTRADAS = 60;

const TIPOS = {
  Public: 'Público',
  Bank: 'Bancario',
  School: 'Escolar',
  Authorities: 'Autoridades',
  Optional: 'Opcional',
  Observance: 'Conmemorativo'
};

const traducirTipos = (tipos) => {
  if (!Array.isArray(tipos) || tipos.length === 0) return 'Público';
  return tipos.map((tipo) => TIPOS[tipo] || tipo).join(', ');
};

const cache = new Map();

const leerCache = (clave) => {
  const entrada = cache.get(clave);
  if (!entrada) return null;
  if (Date.now() > entrada.expira) {
    cache.delete(clave);
    return null;
  }
  return entrada.datos;
};

const guardarCache = (clave, datos) => {
  if (cache.size >= MAX_ENTRADAS) {
    const primeraClave = cache.keys().next().value;
    cache.delete(primeraClave);
  }
  cache.set(clave, { expira: Date.now() + TTL_MS, datos });
};

const obtenerFeriados = async (anio, pais) => {
  const clave = `${pais}-${anio}`;
  const enCache = leerCache(clave);

  if (enCache) {
    return { ...enCache, cacheado: true };
  }

  let respuesta;

  try {
    respuesta = await fetch(`${BASE_URL}/${anio}/${pais}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000)
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw new ApiError(
        504,
        'La API externa de días festivos tardó demasiado en responder. Intenta de nuevo.',
        'API_EXTERNA_TIMEOUT'
      );
    }
    throw new ApiError(
      502,
      'No fue posible conectar con la API externa de días festivos.',
      'API_EXTERNA_SIN_CONEXION'
    );
  }

  if (respuesta.status === 404) {
    throw new ApiError(404, 'No hay información de días festivos para ese país y año.', 'API_EXTERNA_SIN_DATOS');
  }

  if (!respuesta.ok) {
    throw new ApiError(
      502,
      `La API externa respondió con un error (HTTP ${respuesta.status}).`,
      'API_EXTERNA_ERROR'
    );
  }

  let datos;

  try {
    datos = await respuesta.json();
  } catch (error) {
    throw new ApiError(502, 'La API externa devolvió una respuesta no válida.', 'API_EXTERNA_FORMATO');
  }

  if (!Array.isArray(datos)) {
    throw new ApiError(502, 'La API externa devolvió una respuesta inesperada.', 'API_EXTERNA_FORMATO');
  }

  const normalizado = {
    pais,
    anio,
    total: datos.length,
    festivos: datos.map((festivo) => ({
      fecha: festivo.date,
      nombre: festivo.localName || festivo.name,
      nombreOriginal: festivo.name,
      tipo: traducirTipos(festivo.types)
    })),
    fuente: 'Nager.Date',
    cacheado: false
  };

  guardarCache(clave, normalizado);
  return normalizado;
};

const limpiarCache = () => cache.clear();

module.exports = { obtenerFeriados, limpiarCache };
