jest.mock('../config/db', () => ({
  query: jest.fn(),
  ping: jest.fn().mockResolvedValue(true),
  pool: { end: jest.fn() }
}));

const request = require('supertest');
const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const app = require('../app');
const { autorizacion, usuarioDemo } = require('./helpers');

let hash;

beforeAll(async () => {
  hash = await bcrypt.hash('Demo1234!', 4);
});

beforeEach(() => {
  query.mockReset();
});

describe('POST /api/auth/register', () => {
  test('rechaza datos inválidos con detalles', async () => {
    const respuesta = await request(app)
      .post('/api/auth/register')
      .send({ nombre: 'A', correo: 'sin-arroba', password: 'corta' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.codigo).toBe('SOLICITUD_INVALIDA');
    expect(respuesta.body.detalles).toHaveLength(3);
    expect(query).not.toHaveBeenCalled();
  });

  test('rechaza un correo ya registrado', async () => {
    query.mockResolvedValueOnce([{ id: 1 }]);

    const respuesta = await request(app)
      .post('/api/auth/register')
      .send({ nombre: 'Otra Persona', correo: 'demo@taskmanager.com', password: 'Clave1234' });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.codigo).toBe('CONFLICTO');
  });

  test('registra un usuario nuevo con rol usuario', async () => {
    query.mockResolvedValueOnce([]).mockResolvedValueOnce({ insertId: 9 });

    const respuesta = await request(app)
      .post('/api/auth/register')
      .send({ nombre: 'Nueva Persona', correo: 'nueva@taskmanager.com', password: 'Clave1234' });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.usuario).toMatchObject({
      nombre: 'Nueva Persona',
      correo: 'nueva@taskmanager.com',
      rol: 'usuario'
    });
  });
});

describe('POST /api/auth/login', () => {
  test('rechaza un formato de correo inválido', async () => {
    const respuesta = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'correo-invalido', password: 'Demo1234!' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.codigo).toBe('SOLICITUD_INVALIDA');
  });

  test('rechaza una contraseña incorrecta', async () => {
    query.mockResolvedValueOnce([{ ...usuarioDemo, password: hash }]);

    const respuesta = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'demo@taskmanager.com', password: 'Incorrecta1' });

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.codigo).toBe('NO_AUTENTICADO');
  });

  test('inicia sesión y devuelve un token válido', async () => {
    query.mockResolvedValueOnce([{ ...usuarioDemo, password: hash }]);

    const respuesta = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'demo@taskmanager.com', password: 'Demo1234!' });

    expect(respuesta.status).toBe(200);
    expect(typeof respuesta.body.token).toBe('string');
    expect(respuesta.body.usuario).toMatchObject({ correo: 'demo@taskmanager.com', rol: 'usuario' });
  });
});

describe('GET /api/auth/perfil', () => {
  test('rechaza la petición sin token', async () => {
    const respuesta = await request(app).get('/api/auth/perfil');

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.codigo).toBe('NO_AUTENTICADO');
  });

  test('devuelve el perfil del usuario autenticado', async () => {
    query.mockResolvedValueOnce([{ ...usuarioDemo, fecha_registro: '2026-01-01 00:00:00' }]);

    const respuesta = await request(app)
      .get('/api/auth/perfil')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.usuario.correo).toBe('demo@taskmanager.com');
  });
});

describe('POST /api/auth/logout', () => {
  test('revoca el token y bloquea su reutilización', async () => {
    query.mockResolvedValueOnce([{ ...usuarioDemo, password: hash }]);

    const sesion = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'demo@taskmanager.com', password: 'Demo1234!' });

    const token = sesion.body.token;

    const salida = await request(app)
      .post('/api/auth/logout')
      .set({ Authorization: `Bearer ${token}` });

    expect(salida.status).toBe(200);

    const reintento = await request(app)
      .get('/api/auth/perfil')
      .set({ Authorization: `Bearer ${token}` });

    expect(reintento.status).toBe(401);
    expect(reintento.body.mensaje).toMatch(/sesión fue cerrada/i);
  });
});

describe('rutas no registradas', () => {
  test('responde 404 con formato JSON', async () => {
    const respuesta = await request(app).get('/api/no-existe');

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.codigo).toBe('RUTA_NO_ENCONTRADA');
  });
});
