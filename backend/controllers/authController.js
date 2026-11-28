const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { query } = require('../config/db');
const { badRequest, conflicto, noAutorizado, noEncontrado } = require('../utils/errors');
const { esTexto, emailValido, passwordValida, limpiarTexto } = require('../utils/validators');
const { revocar } = require('../utils/tokenStore');

const CAMPOS_PUBLICOS = 'id, nombre, correo, rol, fecha_registro';

const register = async (req, res, next) => {
  try {
    const nombre = limpiarTexto(req.body?.nombre);
    const correo = limpiarTexto(req.body?.correo).toLowerCase();
    const password = req.body?.password;

    const errores = [];
    if (!esTexto(nombre) || nombre.length < 2 || nombre.length > 100) {
      errores.push('El nombre debe tener entre 2 y 100 caracteres.');
    }
    if (!emailValido(correo) || correo.length > 120) {
      errores.push('El correo no tiene un formato válido.');
    }
    if (!passwordValida(password)) {
      errores.push('La contraseña debe tener al menos 8 caracteres e incluir letras y números.');
    }

    if (errores.length > 0) {
      return next(badRequest('Datos de registro inválidos.', errores));
    }

    const existentes = await query('SELECT id FROM usuarios WHERE correo = ? LIMIT 1', [correo]);
    if (existentes.length > 0) {
      return next(conflicto('Ya existe una cuenta registrada con ese correo.'));
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const resultado = await query(
      'INSERT INTO usuarios (nombre, correo, password, rol) VALUES (?, ?, ?, ?) RETURNING id',
      [nombre, correo, passwordHash, 'usuario']
    );

    return res.status(201).json({
      mensaje: 'Usuario registrado correctamente.',
      usuario: { id: resultado.insertId, nombre, correo, rol: 'usuario' }
    });
  } catch (error) {
    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const correo = limpiarTexto(req.body?.correo).toLowerCase();
    const password = req.body?.password;

    if (!emailValido(correo) || typeof password !== 'string' || password.length === 0) {
      return next(badRequest('Debes indicar un correo válido y una contraseña.'));
    }

    const usuarios = await query(
      'SELECT id, nombre, correo, password, rol FROM usuarios WHERE correo = ? LIMIT 1',
      [correo]
    );

    if (usuarios.length === 0) {
      return next(noAutorizado('Correo o contraseña incorrectos.'));
    }

    const usuario = usuarios[0];
    const coincide = await bcrypt.compare(password, usuario.password);

    if (!coincide) {
      return next(noAutorizado('Correo o contraseña incorrectos.'));
    }

    const jti = crypto.randomUUID();
    const token = jwt.sign(
      { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol, jti },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
    );

    return res.json({
      mensaje: 'Sesión iniciada correctamente.',
      token,
      usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol }
    });
  } catch (error) {
    return next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    revocar(req.usuario.jti, req.usuario.exp);
    return res.json({ mensaje: 'Sesión cerrada correctamente.' });
  } catch (error) {
    return next(error);
  }
};

const perfil = async (req, res, next) => {
  try {
    const usuarios = await query(`SELECT ${CAMPOS_PUBLICOS} FROM usuarios WHERE id = ? LIMIT 1`, [
      req.usuario.id
    ]);

    if (usuarios.length === 0) {
      return next(noEncontrado('El usuario ya no existe.'));
    }

    return res.json({ usuario: usuarios[0] });
  } catch (error) {
    return next(error);
  }
};

module.exports = { register, login, logout, perfil };
