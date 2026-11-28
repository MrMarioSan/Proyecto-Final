const esTexto = (valor) => typeof valor === 'string' && valor.trim().length > 0;

const emailValido = (correo) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(correo || '').trim());

const passwordValida = (password) =>
  typeof password === 'string' && password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);

const ESTADOS = ['Pendiente', 'En Proceso', 'Completada'];
const PRIORIDADES = ['Baja', 'Media', 'Alta'];

const fechaValida = (fecha) => {
  if (fecha === null || fecha === '') return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha))) return false;
  const d = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === fecha;
};

const limpiarTexto = (valor) => String(valor ?? '').trim();

module.exports = {
  esTexto,
  emailValido,
  passwordValida,
  fechaValida,
  limpiarTexto,
  ESTADOS,
  PRIORIDADES
};
