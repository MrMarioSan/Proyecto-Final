jest.mock('../config/db', () => ({
  query: jest.fn(),
  ping: jest.fn().mockResolvedValue(true),
  pool: { end: jest.fn() }
}));

const request = require('supertest');
const app = require('../app');
const { limpiarCache } = require('../services/externaService');
const { autorizacion, usuarioDemo } = require('./helpers');

const festivos = [
  {
    date: '2026-01-01',
    localName: 'Año Nuevo',
    name: "New Year's Day",
    types: ['Public']
  },
  {
    date: '2026-04-02',
    localName: 'Jueves Santo',
    name: 'Maundy Thursday',
    types: ['Bank', 'School']
  }
];

beforeEach(() => {
  limpiarCache();
  global.fetch = jest.fn();
});

afterAll(() => {
  delete global.fetch;
});

describe('GET /api/externa/paises', () => {
  test('devuelve el catálogo sin exigir token', async () => {
    const respuesta = await request(app).get('/api/externa/paises');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.datos).toEqual(
      expect.arrayContaining([{ codigo: 'MX', nombre: 'México' }])
    );
    expect(respuesta.body.fuente).toBe('Nager.Date');
  });
});

describe('GET /api/externa/feriados', () => {
  test('exige autenticación', async () => {
    const respuesta = await request(app).get('/api/externa/feriados?anio=2026&pais=MX');

    expect(respuesta.status).toBe(401);
  });

  test('normaliza los datos de la API externa', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => festivos
    });

    const respuesta = await request(app)
      .get('/api/externa/feriados?anio=2026&pais=MX')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toMatchObject({ pais: 'MX', anio: 2026, total: 2, cacheado: false });
    expect(respuesta.body.festivos[0]).toMatchObject({
      fecha: '2026-01-01',
      nombre: 'Año Nuevo',
      tipo: 'Público'
    });
    expect(respuesta.body.festivos[1].tipo).toBe('Bancario, Escolar');
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test('usa la caché en la segunda consulta', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => festivos
    });

    const primera = await request(app)
      .get('/api/externa/feriados?anio=2026&pais=MX')
      .set(autorizacion(usuarioDemo));

    const segunda = await request(app)
      .get('/api/externa/feriados?anio=2026&pais=MX')
      .set(autorizacion(usuarioDemo));

    expect(primera.body.cacheado).toBe(false);
    expect(segunda.body.cacheado).toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test('responde 504 cuando la API externa agota el tiempo', async () => {
    const error = new Error('tiempo agotado');
    error.name = 'TimeoutError';
    global.fetch.mockRejectedValue(error);

    const respuesta = await request(app)
      .get('/api/externa/feriados?anio=2026&pais=MX')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(504);
    expect(respuesta.body.codigo).toBe('API_EXTERNA_TIMEOUT');
  });

  test('responde 502 cuando no hay conexión', async () => {
    global.fetch.mockRejectedValue(new TypeError('fetch failed'));

    const respuesta = await request(app)
      .get('/api/externa/feriados?anio=2026&pais=MX')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(502);
    expect(respuesta.body.codigo).toBe('API_EXTERNA_SIN_CONEXION');
  });

  test('responde 404 cuando la API no tiene datos', async () => {
    global.fetch.mockResolvedValue({ ok: false, status: 404 });

    const respuesta = await request(app)
      .get('/api/externa/feriados?anio=2026&pais=ZZ')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.codigo).toBe('API_EXTERNA_SIN_DATOS');
  });

  test('responde 502 cuando la API falla con un error HTTP', async () => {
    global.fetch.mockResolvedValue({ ok: false, status: 500 });

    const respuesta = await request(app)
      .get('/api/externa/feriados?anio=2026&pais=MX')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(502);
    expect(respuesta.body.codigo).toBe('API_EXTERNA_ERROR');
  });

  test('responde 502 cuando la respuesta no es JSON válido', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => {
        throw new SyntaxError('JSON inválido');
      }
    });

    const respuesta = await request(app)
      .get('/api/externa/feriados?anio=2026&pais=MX')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(502);
    expect(respuesta.body.codigo).toBe('API_EXTERNA_FORMATO');
  });

  test('responde 502 cuando la respuesta no es un arreglo', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ mensaje: 'inesperado' })
    });

    const respuesta = await request(app)
      .get('/api/externa/feriados?anio=2026&pais=MX')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(502);
    expect(respuesta.body.codigo).toBe('API_EXTERNA_FORMATO');
  });

  test('valida el año y el país antes de llamar a la API', async () => {
    const anioInvalido = await request(app)
      .get('/api/externa/feriados?anio=1999&pais=MX')
      .set(autorizacion(usuarioDemo));

    const paisInvalido = await request(app)
      .get('/api/externa/feriados?anio=2026&pais=XXX')
      .set(autorizacion(usuarioDemo));

    expect(anioInvalido.status).toBe(400);
    expect(paisInvalido.status).toBe(400);
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
