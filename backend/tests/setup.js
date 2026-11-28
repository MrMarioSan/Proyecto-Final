process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'clave-de-pruebas-suficientemente-larga-1234567890';
process.env.JWT_EXPIRES_IN = '1h';
process.env.DB_HOST = 'localhost';
process.env.DB_USER = 'root';
process.env.DB_PASSWORD = '';
process.env.DB_NAME = 'taskmanager';
process.env.CORS_ORIGIN = 'http://localhost:5173';

console.error = () => {};
