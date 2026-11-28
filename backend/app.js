require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { ping } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const tareaRoutes = require('./routes/tareaRoutes');
const usuarioRoutes = require('./routes/usuarioRoutes');
const externaRoutes = require('./routes/externaRoutes');
const { manejadorErrores, noEncontradoHandler } = require('./middlewares/errorHandler');

const app = express();

const origenesPermitidos = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origen) => origen.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: origenesPermitidos.length > 0 ? origenesPermitidos : true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

app.use(express.json({ limit: '100kb' }));

app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'no-referrer');
  res.set('X-Powered-By', '');
  next();
});

app.get('/', (req, res) => {
  res.json({
    mensaje: 'API del Sistema de Gestión de Tareas',
    version: '2.0.0',
    endpoints: ['/api/health', '/api/auth', '/api/tareas', '/api/usuarios', '/api/externa']
  });
});

app.get('/api/health', async (req, res) => {
  try {
    await ping();
    res.json({
      estado: 'ok',
      baseDatos: 'conectada',
      entorno: process.env.NODE_ENV || 'development',
      tiempoActivo: Math.floor(process.uptime())
    });
  } catch (error) {
    res.status(503).json({
      estado: 'degradado',
      baseDatos: 'sin conexión',
      mensaje: 'El servidor está activo pero no puede comunicarse con la base de datos.'
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/tareas', tareaRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/externa', externaRoutes);

app.use(noEncontradoHandler);
app.use(manejadorErrores);

module.exports = app;
