import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, sesionGuardada } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => sesionGuardada.usuario());
  const [cargando, setCargando] = useState(() => Boolean(sesionGuardada.token()));

  const cerrarSesionLocal = useCallback(() => {
    sesionGuardada.limpiar();
    setUsuario(null);
  }, []);

  useEffect(() => {
    if (!sesionGuardada.token()) {
      setCargando(false);
      return;
    }

    let activo = true;

    api('/auth/perfil')
      .then((datos) => {
        if (activo) {
          setUsuario(datos.usuario);
          sesionGuardada.guardar(sesionGuardada.token(), datos.usuario);
        }
      })
      .catch(() => {
        if (activo) {
          cerrarSesionLocal();
        }
      })
      .finally(() => {
        if (activo) {
          setCargando(false);
        }
      });

    return () => {
      activo = false;
    };
  }, [cerrarSesionLocal]);

  useEffect(() => {
    const manejarExpiracion = () => cerrarSesionLocal();
    window.addEventListener('sesion-expirada', manejarExpiracion);
    return () => window.removeEventListener('sesion-expirada', manejarExpiracion);
  }, [cerrarSesionLocal]);

  const iniciarSesion = useCallback(async (correo, password) => {
    const datos = await api('/auth/login', {
      metodo: 'POST',
      cuerpo: { correo, password },
      conToken: false
    });

    sesionGuardada.guardar(datos.token, datos.usuario);
    setUsuario(datos.usuario);
    return datos.usuario;
  }, []);

  const registrar = useCallback(
    async (datos) => {
      await api('/auth/register', { metodo: 'POST', cuerpo: datos, conToken: false });
      return iniciarSesion(datos.correo, datos.password);
    },
    [iniciarSesion]
  );

  const cerrarSesion = useCallback(async () => {
    try {
      await api('/auth/logout', { metodo: 'POST' });
    } catch {
      cerrarSesionLocal();
    }
    cerrarSesionLocal();
  }, [cerrarSesionLocal]);

  const valor = useMemo(
    () => ({
      usuario,
      cargando,
      autenticado: Boolean(usuario),
      esAdmin: usuario?.rol === 'admin',
      iniciarSesion,
      registrar,
      cerrarSesion
    }),
    [usuario, cargando, iniciarSesion, registrar, cerrarSesion]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }

  return contexto;
}
