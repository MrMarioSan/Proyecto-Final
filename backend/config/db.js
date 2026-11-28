const { Pool, types } = require('pg');

types.setTypeParser(types.builtins.DATE, (valor) => valor);
types.setTypeParser(types.builtins.TIMESTAMP, (valor) => valor);
types.setTypeParser(types.builtins.TIMESTAMPTZ, (valor) => valor);

const usarSsl = process.env.DB_SSL === 'true';

const conexion = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'taskmanager'
    };

const pool = new Pool({
  ...conexion,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  ...(usarSsl ? { ssl: { rejectUnauthorized: process.env.DB_SSL_STRICT === 'true' } } : {})
});

const convertirParametros = (sql) => {
  let indice = 0;
  return sql.replace(/\?/g, () => `$${++indice}`);
};

const query = async (sql, params = []) => {
  const resultado = await pool.query(convertirParametros(sql), params);
  const filas = resultado.rows;
  filas.rowCount = resultado.rowCount;
  filas.affectedRows = resultado.rowCount;

  if (resultado.command === 'INSERT' && filas[0] && filas[0].id !== undefined) {
    filas.insertId = filas[0].id;
  }

  return filas;
};

const ping = async () => {
  await pool.query('SELECT 1');
  return true;
};

module.exports = { pool, query, ping, convertirParametros };
