require('dotenv').config();

const app = require('./app');
const { validarEntorno } = require('./config/env');
const { ping, pool } = require('./config/db');
const { limpiarExpirados } = require('./utils/tokenStore');

const PORT = Number(process.env.PORT) || 3000;

const iniciar = async () => {
  validarEntorno();

  try {
    await ping();
    console.log('Conexión exitosa a PostgreSQL');
  } catch (error) {
    console.error('No fue posible conectar con PostgreSQL:', error.message);
    console.error('Revisa DATABASE_URL o las variables DB_* de tu archivo .env y que PostgreSQL esté activo.');
    process.exit(1);
  }

  const servidor = app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`);
  });

  const limpieza = setInterval(limpiarExpirados, 10 * 60 * 1000);
  limpieza.unref();

  const cerrar = async (senal) => {
    console.log(`\n${senal} recibido. Cerrando servidor…`);
    servidor.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => cerrar('SIGINT'));
  process.on('SIGTERM', () => cerrar('SIGTERM'));
};

iniciar();

module.exports = { iniciar };
