const { query } = require('../config/db');
const { badRequest, noEncontrado, conflicto } = require('../utils/errors');
const { limpiarTexto } = require('../utils/validators');

const listarUsuarios = async (req, res, next) => {
  try {
    const usuarios = await query(
      `SELECT u.id, u.nombre, u.correo, u.rol, u.fecha_registro,
              COUNT(t.id)::int AS total_tareas
         FROM usuarios u
         LEFT JOIN tareas t ON t.usuario_id = u.id
        GROUP BY u.id
        ORDER BY u.fecha_registro ASC`
    );

    return res.json({ datos: usuarios, total: usuarios.length });
  } catch (error) {
    return next(error);
  }
};

const actualizarRol = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const rol = limpiarTexto(req.body?.rol);

    if (!Number.isInteger(id) || id <= 0) {
      return next(badRequest('Identificador de usuario inválido.'));
    }

    if (!['admin', 'usuario'].includes(rol)) {
      return next(badRequest('El rol debe ser "admin" o "usuario".'));
    }

    if (id === req.usuario.id) {
      return next(conflicto('No puedes cambiar tu propio rol.'));
    }

    const resultado = await query('UPDATE usuarios SET rol = ? WHERE id = ?', [rol, id]);

    if (resultado.affectedRows === 0) {
      return next(noEncontrado('Usuario no encontrado.'));
    }

    return res.json({ mensaje: 'Rol actualizado correctamente.', id, rol });
  } catch (error) {
    return next(error);
  }
};

module.exports = { listarUsuarios, actualizarRol };
