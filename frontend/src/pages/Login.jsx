import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthLayout } from '../components/AuthLayout';
import { IconLock, IconMail } from '../components/Icons';

const CUENTAS = [
  { etiqueta: 'Cuenta de usuario', correo: 'demo@taskmanager.com', password: 'Demo1234!' },
  { etiqueta: 'Cuenta de administrador', correo: 'admin@taskmanager.com', password: 'Admin1234!' }
];

export function Login() {
  const { iniciarSesion, autenticado } = useAuth();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const navegar = useNavigate();
  const ubicacion = useLocation();

  if (autenticado) {
    return <Navigate to="/" replace />;
  }

  const enviar = async (evento) => {
    evento.preventDefault();
    setError(null);

    if (!correo.trim() || !password) {
      setError('Escribe tu correo y tu contraseña para continuar.');
      return;
    }

    setEnviando(true);

    try {
      await iniciarSesion(correo.trim(), password);
      navegar(ubicacion.state?.desde?.pathname || '/', { replace: true });
    } catch (fallo) {
      setError(fallo.message);
    } finally {
      setEnviando(false);
    }
  };

  const usarCuenta = (cuenta) => {
    setCorreo(cuenta.correo);
    setPassword(cuenta.password);
    setError(null);
  };

  return (
    <AuthLayout>
      <h2>Iniciar sesión</h2>
      <p className="auth__ayuda">Usa tu correo y contraseña para entrar a tus tareas.</p>

      <form className="formulario" onSubmit={enviar} noValidate>
        {error ? (
          <div className="alerta alerta--error" role="alert">
            {error}
          </div>
        ) : null}

        <div className="campo">
          <label htmlFor="correo">Correo electrónico</label>
          <div className="campo__con-icono">
            <IconMail width="18" height="18" aria-hidden="true" />
            <input
              id="correo"
              name="correo"
              type="email"
              autoComplete="username"
              spellCheck={false}
              value={correo}
              onChange={(evento) => setCorreo(evento.target.value)}
              placeholder="tu@correo.com"
              data-autofocus
              required
            />
          </div>
        </div>

        <div className="campo">
          <label htmlFor="password">Contraseña</label>
          <div className="campo__con-icono">
            <IconLock width="18" height="18" aria-hidden="true" />
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(evento) => setPassword(evento.target.value)}
              placeholder="Tu contraseña"
              required
            />
          </div>
        </div>

        <button type="submit" className="boton boton--primario boton--bloque" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>

      <div className="cuentas-demo">
        <p>Cuentas de demostración</p>
        <div className="cuentas-demo__botones">
          {CUENTAS.map((cuenta) => (
            <button
              key={cuenta.correo}
              type="button"
              className="boton boton--fantasma boton--pequeno"
              onClick={() => usarCuenta(cuenta)}
            >
              {cuenta.etiqueta}
            </button>
          ))}
        </div>
        <small>Se completan los datos; después pulsa Entrar.</small>
      </div>

      <p className="auth__cambio">
        ¿No tienes cuenta? <Link to="/registro">Crear una cuenta</Link>
      </p>
    </AuthLayout>
  );
}
