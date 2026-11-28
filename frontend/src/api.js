const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(mensaje, estado, codigo, detalles) {
    super(mensaje);
    this.estado = estado;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

export const sesionGuardada = {
  token: () => localStorage.getItem('tm_token'),
  usuario: () => {
    try {
      return JSON.parse(localStorage.getItem('tm_usuario') || 'null');
    } catch {
      return null;
    }
  },
  guardar: (token, usuario) => {
    localStorage.setItem('tm_token', token);
    localStorage.setItem('tm_usuario', JSON.stringify(usuario));
  },
  limpiar: () => {
    localStorage.removeItem('tm_token');
    localStorage.removeItem('tm_usuario');
  }
};

export async function api(ruta, { metodo = 'GET', cuerpo, conToken = true } = {}) {
  const headers = { Accept: 'application/json' };

  if (cuerpo !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const token = sesionGuardada.token();

  if (conToken && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let respuesta;

  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo)
    });
  } catch {
    throw new ApiError(
      'No se pudo conectar con el servidor. Revisa que el backend esté en ejecución.',
      0,
      'SIN_CONEXION'
    );
  }

  const texto = await respuesta.text();
  let datos = null;

  if (texto) {
    try {
      datos = JSON.parse(texto);
    } catch {
      datos = null;
    }
  }

  if (!respuesta.ok) {
    if (respuesta.status === 401 && conToken) {
      window.dispatchEvent(new Event('sesion-expirada'));
    }

    throw new ApiError(
      datos?.mensaje || `La solicitud falló con el código ${respuesta.status}.`,
      respuesta.status,
      datos?.codigo || 'ERROR',
      datos?.detalles || null
    );
  }

  return datos;
}
