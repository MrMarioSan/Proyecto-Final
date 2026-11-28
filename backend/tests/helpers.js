const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const usuarioDemo = {
  id: 2,
  nombre: 'Noe Arrevillaga',
  correo: 'demo@taskmanager.com',
  rol: 'usuario'
};

const usuarioAdmin = {
  id: 1,
  nombre: 'Administrador',
  correo: 'admin@taskmanager.com',
  rol: 'admin'
};

const firmar = (usuario = usuarioDemo) =>
  jwt.sign({ ...usuario, jti: crypto.randomUUID() }, process.env.JWT_SECRET, {
    expiresIn: '1h'
  });

const autorizacion = (usuario) => ({ Authorization: `Bearer ${firmar(usuario)}` });

const tareaBase = (cambios = {}) => ({
  id: 3,
  titulo: 'Revisar documentación',
  descripcion: 'Revisar arquitectura y endpoints.',
  estado: 'Pendiente',
  prioridad: 'Media',
  fecha_limite: '2026-12-20',
  usuario_id: 2,
  usuario_nombre: 'Noe Arrevillaga',
  fecha_creacion: '2026-11-27 10:00:00',
  fecha_actualizacion: '2026-11-27 10:00:00',
  ...cambios
});

module.exports = { usuarioDemo, usuarioAdmin, firmar, autorizacion, tareaBase };
