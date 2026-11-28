import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthLayout } from '../components/AuthLayout';
import { IconLock, IconMail, IconUser } from '../components/Icons';

const INICIAL = { nombre: '', correo: '', password: '', confirmar: '' };

export function Register() {
  const { registrar, autenticado } = useAuth();
  const [formulario, setFormulario] = useState(INICIAL);
  const [errores, setErrores] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const navegar = useNavigate();

  if (autenticado) {
    return <Navigate to="/" replace />;
  }

  const cambiar = (campo) => (evento) => {
    setFormulario((actual) => ({ ...actual, [campo]: evento.target.value }));
  };

  const marcarInvalido = (predicado) =>
    errores.length > 0 && predicado(formulario) ? 'true' : undefined;

  const enviar = async (evento) => {
    evento.preventDefault();

    const locales = [];

    if (formulario.nombre.trim().length < 2) {
      locales.push('El nombre debe tener al menos 2 caracteres.');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formulario.correo.trim())) {
      locales.push('El correo no tiene un formato válido.');
    }

    if (
      formulario.password.length < 8 ||
      !/[A-Za-z]/.test(formulario.password) ||
      !/\d/.test(formulario.password)
    ) {
      locales.push('La contraseña debe tener al menos 8 caracteres e incluir letras y números.');
    }

    if (formulario.password !== formulario.confirmar) {
      locales.push('Las contraseñas no coinciden.');
    }

    if (locales.length > 0) {
      setErrores(locales);
      return;
    }

    setErrores([]);
    setEnviando(true);

    try {
      await registrar({
        nombre: formulario.nombre.trim(),
        correo: formulario.correo.trim(),
        password: formulario.password
      });
      navegar('/', { replace: true });
    } catch (fallo) {
      setErrores(fallo.detalles?.length ? fallo.detalles : [fallo.message]);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AuthLayout>
      <h2>Crear cuenta</h2>
      <p className="auth__ayuda">Empieza a organizar tus pendientes en menos de un minuto.</p>

      <form className="formulario" onSubmit={enviar} noValidate>
        {errores.length > 0 ? (
          <div className="alerta alerta--error" role="alert">
            <ul>
              {errores.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="campo">
          <label htmlFor="nombre">Nombre completo</label>
          <div className="campo__con-icono">
            <IconUser width="18" height="18" aria-hidden="true" />
            <input
              id="nombre"
              name="nombre"
              type="text"
              autoComplete="name"
              value={formulario.nombre}
              onChange={cambiar('nombre')}
              placeholder="Ej. Noe Arrevillaga"
              maxLength={100}
              aria-invalid={marcarInvalido((f) => f.nombre.trim().length < 2)}
              data-autofocus
              required
            />
          </div>
        </div>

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
              value={formulario.correo}
              onChange={cambiar('correo')}
              placeholder="tu@correo.com"
              aria-invalid={marcarInvalido(
                (f) => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.correo.trim())
              )}
              required
            />
          </div>
        </div>

        <div className="formulario__fila">
          <div className="campo">
            <label htmlFor="password">Contraseña</label>
            <div className="campo__con-icono">
              <IconLock width="18" height="18" aria-hidden="true" />
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={formulario.password}
                onChange={cambiar('password')}
                placeholder="Mínimo 8 caracteres"
                aria-invalid={marcarInvalido(
                  (f) => f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)
                )}
                required
              />
            </div>
          </div>

          <div className="campo">
            <label htmlFor="confirmar">Confirmar contraseña</label>
            <div className="campo__con-icono">
              <IconLock width="18" height="18" aria-hidden="true" />
              <input
                id="confirmar"
                name="confirmar"
                type="password"
                autoComplete="new-password"
                value={formulario.confirmar}
                onChange={cambiar('confirmar')}
                placeholder="Repite la contraseña"
                aria-invalid={marcarInvalido((f) => f.password !== f.confirmar)}
                required
              />
            </div>
          </div>
        </div>

        <button type="submit" className="boton boton--primario boton--bloque" disabled={enviando}>
          {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>

      <p className="auth__cambio">
        ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
      </p>
    </AuthLayout>
  );
}
