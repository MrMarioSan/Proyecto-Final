jest.mock('../config/db', () => ({
  query: jest.fn(),
  ping: jest.fn().mockResolvedValue(true),
  pool: { end: jest.fn() }
}));

const request = require('supertest');
const { query } = require('../config/db');
const app = require('../app');
const { autorizacion, usuarioDemo, usuarioAdmin, tareaBase } = require('./helpers');

beforeEach(() => {
  query.mockReset();
});

describe('GET /api/tareas', () => {
  test('exige autenticación', async () => {
    const respuesta = await request(app).get('/api/tareas');

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.codigo).toBe('NO_AUTENTICADO');
  });

  test('limita la lista a las tareas del usuario', async () => {
    query.mockImplementation(async (sql) => {
      if (sql.includes('COUNT(*)::int AS total FROM tareas t')) return [{ total: 1 }];
      if (sql.includes('JOIN usuarios u')) return [tareaBase()];
      throw new Error(`SQL inesperado: ${sql}`);
    });

    const respuesta = await request(app)
      .get('/api/tareas?pagina=2&limite=2')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.paginacion).toMatchObject({ pagina: 2, limite: 2, total: 1, totalPaginas: 1 });
    expect(respuesta.body.datos).toHaveLength(1);

    expect(query.mock.calls[0][1]).toEqual([usuarioDemo.id]);
    expect(query.mock.calls[1][1]).toEqual([usuarioDemo.id]);
    expect(query.mock.calls[1][0]).toContain('LIMIT 2 OFFSET 2');
  });

  test('aplica filtros de estado, prioridad y búsqueda', async () => {
    query.mockImplementation(async (sql) => {
      if (sql.includes('COUNT(*)::int AS total FROM tareas t')) return [{ total: 0 }];
      if (sql.includes('JOIN usuarios u')) return [];
      throw new Error(`SQL inesperado: ${sql}`);
    });

    const respuesta = await request(app)
      .get('/api/tareas?estado=Pendiente&prioridad=Alta&buscar=doc&orden=prioridad')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(200);
    expect(query.mock.calls[0][1]).toEqual([
      usuarioDemo.id,
      'Pendiente',
      'Alta',
      '%doc%',
      '%doc%'
    ]);
    expect(query.mock.calls[1][0]).toContain(
      "CASE t.prioridad WHEN 'Alta' THEN 1 WHEN 'Media' THEN 2 ELSE 3 END"
    );
    expect(respuesta.body.paginacion.totalPaginas).toBe(1);
  });

  test('rechaza un estado inválido', async () => {
    const respuesta = await request(app)
      .get('/api/tareas?estado=Invalido')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.codigo).toBe('SOLICITUD_INVALIDA');
  });

  test('el administrador puede consultar todas las tareas y filtrar por usuario', async () => {
    query.mockImplementation(async (sql) => {
      if (sql.includes('COUNT(*)::int AS total FROM tareas t')) return [{ total: 2 }];
      if (sql.includes('JOIN usuarios u')) return [tareaBase(), tareaBase({ id: 4, usuario_id: 1 })];
      throw new Error(`SQL inesperado: ${sql}`);
    });

    const respuesta = await request(app)
      .get('/api/tareas?usuario_id=2')
      .set(autorizacion(usuarioAdmin));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.datos).toHaveLength(2);
    expect(query.mock.calls[0][1]).toEqual([2]);
  });
});

describe('POST /api/tareas', () => {
  test('rechaza un título demasiado corto', async () => {
    const respuesta = await request(app)
      .post('/api/tareas')
      .set(autorizacion(usuarioDemo))
      .send({ titulo: 'ab' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.detalles[0]).toMatch(/título/i);
    expect(query).not.toHaveBeenCalled();
  });

  test('crea una tarea para el usuario autenticado', async () => {
    query
      .mockResolvedValueOnce({ insertId: 12 })
      .mockResolvedValueOnce([tareaBase({ id: 12, titulo: 'Nueva tarea', prioridad: 'Alta' })]);

    const respuesta = await request(app)
      .post('/api/tareas')
      .set(autorizacion(usuarioDemo))
      .send({
        titulo: 'Nueva tarea',
        descripcion: 'Detalle de la tarea',
        estado: 'Pendiente',
        prioridad: 'Alta',
        fecha_limite: '2026-12-31'
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.tarea).toMatchObject({ id: 12, titulo: 'Nueva tarea' });
    expect(query.mock.calls[0][1]).toEqual([
      'Nueva tarea',
      'Detalle de la tarea',
      'Pendiente',
      'Alta',
      '2026-12-31',
      usuarioDemo.id
    ]);
  });
});

describe('GET /api/tareas/:id', () => {
  test('rechaza un identificador inválido', async () => {
    const respuesta = await request(app)
      .get('/api/tareas/abc')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(400);
  });

  test('impide leer una tarea de otro usuario', async () => {
    query.mockResolvedValueOnce([tareaBase({ usuario_id: 1, usuario_nombre: 'Administrador' })]);

    const respuesta = await request(app)
      .get('/api/tareas/3')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.codigo).toBe('PROHIBIDO');
  });

  test('permite al administrador leer cualquier tarea', async () => {
    query.mockResolvedValueOnce([tareaBase()]);

    const respuesta = await request(app)
      .get('/api/tareas/3')
      .set(autorizacion(usuarioAdmin));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.tarea.id).toBe(3);
  });

  test('responde 404 cuando la tarea no existe', async () => {
    query.mockResolvedValueOnce([]);

    const respuesta = await request(app)
      .get('/api/tareas/99')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(404);
  });
});

describe('PUT /api/tareas/:id', () => {
  test('actualiza una tarea propia', async () => {
    query
      .mockResolvedValueOnce([tareaBase()])
      .mockResolvedValueOnce({ affectedRows: 1 })
      .mockResolvedValueOnce([tareaBase({ estado: 'Completada' })]);

    const respuesta = await request(app)
      .put('/api/tareas/3')
      .set(autorizacion(usuarioDemo))
      .send({ estado: 'Completada' });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.tarea.estado).toBe('Completada');
    expect(query.mock.calls[1][0]).toContain('UPDATE tareas SET estado = ?');
  });

  test('no permite actualizar tareas ajenas', async () => {
    query.mockResolvedValueOnce([tareaBase({ usuario_id: 1 })]);

    const respuesta = await request(app)
      .put('/api/tareas/3')
      .set(autorizacion(usuarioDemo))
      .send({ estado: 'Completada' });

    expect(respuesta.status).toBe(403);
    expect(query).toHaveBeenCalledTimes(1);
  });

  test('rechaza un cuerpo sin campos', async () => {
    query.mockResolvedValueOnce([tareaBase()]);

    const respuesta = await request(app)
      .put('/api/tareas/3')
      .set(autorizacion(usuarioDemo))
      .send({});

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.mensaje).toMatch(/al menos un campo/i);
  });
});

describe('DELETE /api/tareas/:id', () => {
  test('elimina una tarea propia', async () => {
    query
      .mockResolvedValueOnce([tareaBase()])
      .mockResolvedValueOnce({ affectedRows: 1 });

    const respuesta = await request(app)
      .delete('/api/tareas/3')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.id).toBe(3);
  });

  test('no permite eliminar tareas ajenas', async () => {
    query.mockResolvedValueOnce([tareaBase({ usuario_id: 1 })]);

    const respuesta = await request(app)
      .delete('/api/tareas/3')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(403);
    expect(query).toHaveBeenCalledTimes(1);
  });
});

describe('GET /api/tareas/resumen', () => {
  test('calcula totales por estado y tareas vencidas', async () => {
    query.mockImplementation(async (sql) => {
      if (sql.includes('GROUP BY estado')) {
        return [
          { estado: 'Pendiente', total: 2 },
          { estado: 'Completada', total: 1 }
        ];
      }
      if (sql.includes('CURRENT_DATE')) return [{ total: 1 }];
      throw new Error(`SQL inesperado: ${sql}`);
    });

    const respuesta = await request(app)
      .get('/api/tareas/resumen')
      .set(autorizacion(usuarioDemo));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.resumen).toEqual({
      total: 3,
      porEstado: { Pendiente: 2, 'En Proceso': 0, Completada: 1 },
      vencidas: 1
    });
    expect(query.mock.calls[0][1]).toEqual([usuarioDemo.id]);
  });
});
