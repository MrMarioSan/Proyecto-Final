jest.mock('pg', () => {
  const query = jest.fn();
  return {
    query,
    Pool: jest.fn(() => ({ query, end: jest.fn() })),
    types: {
      builtins: { DATE: 1082, TIMESTAMP: 1114, TIMESTAMPTZ: 1184 },
      setTypeParser: jest.fn()
    }
  };
});

const pg = require('pg');
const { query, convertirParametros } = require('../config/db');

beforeEach(() => {
  pg.query.mockReset();
});

describe('convertirParametros', () => {
  test('convierte los marcadores ? en $1, $2, ...', () => {
    expect(convertirParametros('SELECT * FROM t WHERE a = ? AND b = ?')).toBe(
      'SELECT * FROM t WHERE a = $1 AND b = $2'
    );
  });
});

describe('query', () => {
  test('devuelve las filas y expone rowCount y affectedRows', async () => {
    pg.query.mockResolvedValue({
      rows: [{ id: 1, titulo: 'Tarea' }],
      rowCount: 1,
      command: 'SELECT'
    });

    const filas = await query('SELECT * FROM tareas WHERE id = ?', [1]);

    expect(pg.query).toHaveBeenCalledWith('SELECT * FROM tareas WHERE id = $1', [1]);
    expect(filas).toHaveLength(1);
    expect(filas.rowCount).toBe(1);
    expect(filas.affectedRows).toBe(1);
    expect(filas.insertId).toBeUndefined();
  });

  test('expone insertId en las inserciones con RETURNING', async () => {
    pg.query.mockResolvedValue({
      rows: [{ id: 42 }],
      rowCount: 1,
      command: 'INSERT'
    });

    const filas = await query('INSERT INTO tareas (titulo) VALUES (?) RETURNING id', ['Nueva']);

    expect(filas.insertId).toBe(42);
  });

  test('expone affectedRows en actualizaciones y eliminaciones', async () => {
    pg.query.mockResolvedValue({ rows: [], rowCount: 0, command: 'UPDATE' });

    const filas = await query('UPDATE tareas SET estado = ? WHERE id = ?', ['Completada', 99]);

    expect(filas.affectedRows).toBe(0);
    expect(filas.rowCount).toBe(0);
  });
});
