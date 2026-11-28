const REQUERIDAS_BASE = ['JWT_SECRET'];
const REQUERIDAS_SIN_URL = ['DB_HOST', 'DB_USER', 'DB_NAME'];

const validarEntorno = () => {
  const requeridas = process.env.DATABASE_URL
    ? REQUERIDAS_BASE
    : [...REQUERIDAS_BASE, ...REQUERIDAS_SIN_URL];
  const faltantes = requeridas.filter((clave) => !process.env[clave]);

  if (faltantes.length > 0) {
    throw new Error(
      `Faltan variables de entorno obligatorias: ${faltantes.join(', ')}. Revisa tu archivo .env (usa .env.example como guía).`
    );
  }

  if (process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET debe tener al menos 32 caracteres.');
  }
};

module.exports = { validarEntorno };
