import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { IconAlert, IconUsers } from '../components/Icons';
import { useToast } from '../components/Toast';

const fechaRegistro = (fecha) =>
  fecha
    ? new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }).format(
        new Date(fecha)
      )
    : '—';

export function Usuarios() {
  const { usuario } = useAuth();
  const mostrarAviso = useToast();
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [recarga, setRecarga] = useState(0);
  const [cambiando, setCambiando] = useState(null);

  useEffect(() => {
    let activo = true;

    setCargando(true);
    setError(null);

    api('/usuarios')
      .then((respuesta) => {
        if (activo) setUsuarios(respuesta.datos);
      })
      .catch((fallo) => {
        if (activo) setError(fallo);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [recarga]);

  const cambiarRol = async (fila, rol) => {
    setCambiando(fila.id);

    try {
      await api(`/usuarios/${fila.id}/rol`, { metodo: 'PATCH', cuerpo: { rol } });
      mostrarAviso(`Rol de ${fila.nombre} actualizado a ${rol === 'admin' ? 'administrador' : 'usuario'}.`);
      setRecarga((valor) => valor + 1);
    } catch (fallo) {
      mostrarAviso(fallo.message, 'error');
    } finally {
      setCambiando(null);
    }
  };

  return (
    <>
      <header className="encabezado">
        <div>
          <h1>Usuarios</h1>
          <p className="encabezado__fecha">Administra quién puede entrar y con qué permisos.</p>
        </div>
      </header>

      <section className="panel" aria-labelledby="usuarios-titulo">
        <div className="panel__cabecera">
          <h2 id="usuarios-titulo">Cuentas registradas</h2>
          <span className="contador">{usuarios.length} en total</span>
        </div>

        {error ? (
          <div className="estado-vacio" role="alert">
            <IconAlert width="26" height="26" aria-hidden="true" />
            <h3>No se pudo cargar la lista</h3>
            <p>{error.message}</p>
            <button
              type="button"
              className="boton boton--primario"
              onClick={() => setRecarga((valor) => valor + 1)}
            >
              Reintentar
            </button>
          </div>
        ) : cargando ? (
          <div className="cargando-lista" role="status" aria-live="polite">
            <span className="sr-only">Cargando usuarios…</span>
            <div className="esqueleto" aria-hidden="true" />
            <div className="esqueleto" aria-hidden="true" />
          </div>
        ) : usuarios.length === 0 ? (
          <div className="estado-vacio">
            <IconUsers width="28" height="28" aria-hidden="true" />
            <h3>Todavía no hay cuentas</h3>
            <p>Cuando alguien se registre, aparecerá en esta lista.</p>
          </div>
        ) : (
          <div className="tabla-envoltura">
            <table className="tabla">
              <caption className="sr-only">Usuarios registrados y sus permisos</caption>
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Tareas</th>
                  <th scope="col">Registro</th>
                  <th scope="col">Rol</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((fila) => (
                  <tr key={fila.id}>
                    <th scope="row" className="tabla__nombre">
                      {fila.nombre}
                      {fila.id === usuario?.id ? <span className="tabla__tu">Tú</span> : null}
                    </th>
                    <td className="tabla__correo">{fila.correo}</td>
                    <td className="tabla__numero">{fila.total_tareas}</td>
                    <td>{fechaRegistro(fila.fecha_registro)}</td>
                    <td>
                      <label className="sr-only" htmlFor={`rol-${fila.id}`}>
                        Rol de {fila.nombre}
                      </label>
                      <select
                        id={`rol-${fila.id}`}
                        className="select-rol"
                        value={fila.rol}
                        disabled={fila.id === usuario?.id || cambiando === fila.id}
                        onChange={(evento) => cambiarRol(fila, evento.target.value)}
                      >
                        <option value="usuario">Usuario</option>
                        <option value="admin">Administrador</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <aside className="nota-api">
        <IconUsers width="18" height="18" aria-hidden="true" />
        <p>
          Los administradores ven y gestionan las tareas de todos. Los usuarios solo pueden acceder a
          las suyas. No puedes cambiar tu propio rol.
        </p>
      </aside>
    </>
  );
}
