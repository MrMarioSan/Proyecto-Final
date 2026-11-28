require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const crearCliente = () => {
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

  return new Client({
    ...conexion,
    ...(usarSsl ? { ssl: { rejectUnauthorized: process.env.DB_SSL_STRICT === 'true' } } : {})
  });
};

const ejecutar = async () => {
  const conexion = crearCliente();
  await conexion.connect();

  try {
    const archivos = ['schema.sql', 'seed.sql'];

    for (const archivo of archivos) {
      const ruta = path.join(__dirname, '..', '..', 'database', archivo);
      const sql = fs.readFileSync(ruta, 'utf8');
      await conexion.query(sql);
      console.log(`✓ ${archivo} ejecutado`);
    }

    const usuarios = await conexion.query('SELECT COUNT(*)::int AS total FROM usuarios');
    const tareas = await conexion.query('SELECT COUNT(*)::int AS total FROM tareas');
    console.log(
      `✓ Base de datos lista (${usuarios.rows[0].total} usuarios, ${tareas.rows[0].total} tareas)`
    );
  } finally {
    await conexion.end();
  }
};

ejecutar().catch((error) => {
  console.error('Error al configurar la base de datos:', error.message);
  process.exit(1);
});
