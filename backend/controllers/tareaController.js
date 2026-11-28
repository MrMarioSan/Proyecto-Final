const { query } = require('../config/db');
const { badRequest, noEncontrado, prohibido } = require('../utils/errors');
const { ESTADOS, PRIORIDADES, fechaValida, limpiarTexto } = require('../utils/validators');

const ORDENES = {
  reciente: 't.fecha_creacion DESC, t.id DESC',
  antigua: 't.fecha_creacion ASC, t.id ASC',
  prioridad:
    "CASE t.prioridad WHEN 'Alta' THEN 1 WHEN 'Media' THEN 2 ELSE 3 END, t.fecha_creacion DESC",
  limite: 't.fecha_limite IS NULL, t.fecha_limite ASC'
};

const enteroEnRango = (valor, porDefecto, minimo, maximo) => {
  const numero = Number.parseInt(valor, 10);
  if (Number.isNaN(numero)) return porDefecto;
  return Math.min(Math.max(numero, minimo), maximo);
};

const esAdmin = (req) => req.usuario.rol === 'admin';

const obtenerTareaAutorizada = async (req) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw badRequest('Identificador de tarea inválido.');
  }

  const filas = await query('SELECT * FROM tareas WHERE id = ? LIMIT 1', [id]);

  if (filas.length === 0) {
    throw noEncontrado('La tarea no existe.');
  }

  const tarea = filas[0];

  if (!esAdmin(req) && tarea.usuario_id !== req.usuario.id) {
    throw prohibido('No puedes acceder a tareas de otro usuario.');
  }

  return tarea;
};

const validarTarea = (cuerpo, { parcial = false } = {}) => {
  const errores = [];
  const datos = {};

  if (!parcial || cuerpo.titulo !== undefined) {
    const titulo = limpiarTexto(cuerpo.titulo);
    if (titulo.length < 3 || titulo.length > 150) {
      errores.push('El título debe tener entre 3 y 150 caracteres.');
    } else {
      datos.titulo = titulo;
    }
  }

  if (!parcial || cuerpo.descripcion !== undefined) {
    const descripcion = limpiarTexto(cuerpo.descripcion);
    if (descripcion.length > 2000) {
      errores.push('La descripción no puede superar los 2000 caracteres.');
    } else {
      datos.descripcion = descripcion || null;
    }
  }

  if (!parcial || cuerpo.estado !== undefined) {
    const estado = limpiarTexto(cuerpo.estado) || 'Pendiente';
    if (!ESTADOS.includes(estado)) {
      errores.push(`El estado debe ser uno de: ${ESTADOS.join(', ')}.`);
    } else {
      datos.estado = estado;
    }
  }

  if (!parcial || cuerpo.prioridad !== undefined) {
    const prioridad = limpiarTexto(cuerpo.prioridad) || 'Media';
    if (!PRIORIDADES.includes(prioridad)) {
      errores.push(`La prioridad debe ser una de: ${PRIORIDADES.join(', ')}.`);
    } else {
      datos.prioridad = prioridad;
    }
  }

  if (!parcial || cuerpo.fecha_limite !== undefined) {
    const fecha = cuerpo.fecha_limite === '' ? null : cuerpo.fecha_limite ?? null;
    if (!fechaValida(fecha)) {
      errores.push('La fecha límite debe tener el formato AAAA-MM-DD.');
    } else {
      datos.fecha_limite = fecha;
    }
  }

  return { errores, datos };
};

const listar = async (req, res, next) => {
  try {
    const pagina = enteroEnRango(req.query.pagina, 1, 1, 10000);
    const limite = enteroEnRango(req.query.limite, 10, 1, 100);
    const offset = (pagina - 1) * limite;

    const filtros = [];
    const parametros = [];

    if (esAdmin(req)) {
      if (req.query.usuario_id !== undefined) {
        const usuarioId = Number(req.query.usuario_id);
        if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
          return next(badRequest('El filtro usuario_id debe ser un número válido.'));
        }
        filtros.push('t.usuario_id = ?');
        parametros.push(usuarioId);
      }
    } else {
      filtros.push('t.usuario_id = ?');
      parametros.push(req.usuario.id);
    }

    if (req.query.estado) {
      if (!ESTADOS.includes(req.query.estado)) {
        return next(badRequest(`El estado debe ser uno de: ${ESTADOS.join(', ')}.`));
      }
      filtros.push('t.estado = ?');
      parametros.push(req.query.estado);
    }

    if (req.query.prioridad) {
      if (!PRIORIDADES.includes(req.query.prioridad)) {
        return next(badRequest(`La prioridad debe ser una de: ${PRIORIDADES.join(', ')}.`));
      }
      filtros.push('t.prioridad = ?');
      parametros.push(req.query.prioridad);
    }

    if (req.query.buscar) {
      filtros.push('(t.titulo ILIKE ? OR t.descripcion ILIKE ?)');
      const patron = `%${limpiarTexto(req.query.buscar).slice(0, 100)}%`;
      parametros.push(patron, patron);
    }

    const where = filtros.length > 0 ? `WHERE ${filtros.join(' AND ')}` : '';
    const orden = ORDENES[req.query.orden] || ORDENES.reciente;

    const [conteo] = await query(
      `SELECT COUNT(*)::int AS total FROM tareas t ${where}`,
      parametros
    );

    const datos = await query(
      `SELECT t.id, t.titulo, t.descripcion, t.estado, t.prioridad, t.fecha_limite,
              t.usuario_id, t.fecha_creacion, t.fecha_actualizacion,
              u.nombre AS usuario_nombre
         FROM tareas t
         JOIN usuarios u ON u.id = t.usuario_id
         ${where}
        ORDER BY ${orden}
        LIMIT ${limite} OFFSET ${offset}`,
      parametros
    );

    return res.json({
      datos,
      paginacion: {
        pagina,
        limite,
        total: conteo.total,
        totalPaginas: Math.max(1, Math.ceil(conteo.total / limite))
      }
    });
  } catch (error) {
    return next(error);
  }
};

const obtener = async (req, res, next) => {
  try {
    const tarea = await obtenerTareaAutorizada(req);
    return res.json({ tarea });
  } catch (error) {
    return next(error);
  }
};

const crear = async (req, res, next) => {
  try {
    const { errores, datos } = validarTarea(req.body || {});

    if (errores.length > 0) {
      return next(badRequest('Datos de la tarea inválidos.', errores));
    }

    let usuarioId = req.usuario.id;

    if (esAdmin(req) && req.body?.usuario_id !== undefined) {
      const solicitado = Number(req.body.usuario_id);
      if (!Number.isInteger(solicitado) || solicitado <= 0) {
        return next(badRequest('usuario_id inválido.'));
      }
      const existe = await query('SELECT id FROM usuarios WHERE id = ? LIMIT 1', [solicitado]);
      if (existe.length === 0) {
        return next(noEncontrado('El usuario indicado no existe.'));
      }
      usuarioId = solicitado;
    }

    const resultado = await query(
      `INSERT INTO tareas (titulo, descripcion, estado, prioridad, fecha_limite, usuario_id)
       VALUES (?, ?, ?, ?, ?, ?) RETURNING id`,
      [datos.titulo, datos.descripcion, datos.estado, datos.prioridad, datos.fecha_limite, usuarioId]
    );

    const filas = await query(
      `SELECT t.*, u.nombre AS usuario_nombre
         FROM tareas t JOIN usuarios u ON u.id = t.usuario_id
        WHERE t.id = ?`,
      [resultado.insertId]
    );

    return res.status(201).json({ mensaje: 'Tarea creada correctamente.', tarea: filas[0] });
  } catch (error) {
    return next(error);
  }
};

const actualizar = async (req, res, next) => {
  try {
    const tarea = await obtenerTareaAutorizada(req);
    const { errores, datos } = validarTarea(req.body || {}, { parcial: true });

    if (errores.length > 0) {
      return next(badRequest('Datos de la tarea inválidos.', errores));
    }

    const campos = Object.keys(datos);

    if (campos.length === 0) {
      return next(badRequest('Envía al menos un campo para actualizar.'));
    }

    const asignaciones = campos.map((campo) => `${campo} = ?`).join(', ');
    const valores = campos.map((campo) => datos[campo]);

    await query(`UPDATE tareas SET ${asignaciones} WHERE id = ?`, [...valores, tarea.id]);

    const filas = await query(
      `SELECT t.*, u.nombre AS usuario_nombre
         FROM tareas t JOIN usuarios u ON u.id = t.usuario_id
        WHERE t.id = ?`,
      [tarea.id]
    );

    return res.json({ mensaje: 'Tarea actualizada correctamente.', tarea: filas[0] });
  } catch (error) {
    return next(error);
  }
};

const eliminar = async (req, res, next) => {
  try {
    const tarea = await obtenerTareaAutorizada(req);
    await query('DELETE FROM tareas WHERE id = ?', [tarea.id]);
    return res.json({ mensaje: 'Tarea eliminada correctamente.', id: tarea.id });
  } catch (error) {
    return next(error);
  }
};

const resumen = async (req, res, next) => {
  try {
    const filtros = [];
    const parametros = [];

    if (!esAdmin(req)) {
      filtros.push('usuario_id = ?');
      parametros.push(req.usuario.id);
    }

    const where = filtros.length > 0 ? `WHERE ${filtros.join(' AND ')}` : '';

    const porEstado = await query(
      `SELECT estado, COUNT(*)::int AS total FROM tareas ${where} GROUP BY estado`,
      parametros
    );

    const [vencidas] = await query(
      `SELECT COUNT(*)::int AS total FROM tareas ${where}
        ${where ? 'AND' : 'WHERE'} fecha_limite IS NOT NULL
          AND fecha_limite < CURRENT_DATE
          AND estado <> 'Completada'`,
      parametros
    );

    const resumenEstados = { Pendiente: 0, 'En Proceso': 0, Completada: 0 };
    porEstado.forEach((fila) => {
      resumenEstados[fila.estado] = fila.total;
    });

    const total = Object.values(resumenEstados).reduce((suma, n) => suma + n, 0);

    return res.json({
      resumen: { total, porEstado: resumenEstados, vencidas: vencidas.total }
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { listar, obtener, crear, actualizar, eliminar, resumen };
