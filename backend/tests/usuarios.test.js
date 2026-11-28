jest.mock('../config/db', () => ({
  query: jest.fn(),
  ping: jest.fn().mockResolvedValue(true),
  pool: { end: jest.fn() }
}));

const request = require('supertest');
const { query } = require('../config/db');
const app = require('../app');
const { autorizacion, usuarioDemo, usuarioAdmin } = require('./helpers');

beforeEach(() => {
  query.mockReset();
});

describe('GET /api/usuarios', () => {
  test('prohíbe el acceso a un usuario normal', async () => {
    const respuesta = await request(app)
      .get('/api/usuarios')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.codigo).toBe('PROHIBIDO');
  });

  test('devuelve la lista de cuentas al administrador', async () => {
    query.mockResolvedValueOnce([
      { id: 1, nombre: 'Administrador', correo: 'admin@taskmanager.com', rol: 'admin', total_tareas: 1 },
      { id: 2, nombre: 'Noe Arrevillaga', correo: 'demo@taskmanager.com', rol: 'usuario', total_tareas: 5 }
    ]);

    const respuesta = await request(app)
      .get('/api/usuarios')
      .set(autorizacion(usuarioAdmin));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.total).toBe(2);
    expect(respuesta.body.datos[1].rol).toBe('usuario');
  });
});

describe('PATCH /api/usuarios/:id/rol', () => {
  test('rechaza un rol no permitido', async () => {
    const respuesta = await request(app)
      .patch('/api/usuarios/2/rol')
      .set(autorizacion(usuarioAdmin))
      .send({ rol: 'superadmin' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.mensaje).toMatch(/admin.*usuario/i);
  });

  test('rechaza un identificador inválido', async () => {
    const respuesta = await request(app)
      .patch('/api/usuarios/abc/rol')
      .set(autorizacion(usuarioAdmin))
      .send({ rol: 'admin' });

    expect(respuesta.status).toBe(400);
  });

  test('impide que el administrador cambie su propio rol', async () => {
    const respuesta = await request(app)
      .patch(`/api/usuarios/${usuarioAdmin.id}/rol`)
      .set(autorizacion(usuarioAdmin))
      .send({ rol: 'usuario' });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.mensaje).toMatch(/tu propio rol/i);
  });

  test('actualiza el rol de otra cuenta', async () => {
    query.mockResolvedValueOnce({ affectedRows: 1 });

    const respuesta = await request(app)
      .patch('/api/usuarios/2/rol')
      .set(autorizacion(usuarioAdmin))
      .send({ rol: 'admin' });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toMatchObject({ id: 2, rol: 'admin' });
  });

  test('responde 404 si la cuenta no existe', async () => {
    query.mockResolvedValueOnce({ affectedRows: 0 });

    const respuesta = await request(app)
      .patch('/api/usuarios/99/rol')
      .set(autorizacion(usuarioAdmin))
      .send({ rol: 'usuario' });

    expect(respuesta.status).toBe(404);
  });
});
