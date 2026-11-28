import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { IconCalendar, IconCheck, IconLogout, IconUsers } from './Icons';

const claseNav = ({ isActive }) => `nav__enlace${isActive ? ' nav__enlace--activo' : ''}`;

export function AppShell() {
  const { usuario, esAdmin, cerrarSesion } = useAuth();

  const iniciales = (usuario?.nombre || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('');

  return (
    <>
      <a className="saltar" href="#contenido">
        Saltar al contenido
      </a>
      <div className="shell">
        <aside className="barra">
          <Link to="/" className="marca">
            <span className="marca__icono" aria-hidden="true">
              <IconCheck width="18" height="18" />
            </span>
            <span className="marca__texto">
              Tareas
              <small>gestión diaria</small>
            </span>
          </Link>

          <nav className="nav" aria-label="Navegación principal">
            <NavLink to="/" end className={claseNav}>
              <IconCheck width="19" height="19" />
              Mis tareas
            </NavLink>
            <NavLink to="/feriados" className={claseNav}>
              <IconCalendar width="19" height="19" />
              Días festivos
            </NavLink>
            {esAdmin ? (
              <NavLink to="/usuarios" className={claseNav}>
                <IconUsers width="19" height="19" />
                Usuarios
              </NavLink>
            ) : null}
          </nav>

          <div className="barra__pie">
            <div className="usuario">
              <span className="usuario__avatar" aria-hidden="true">
                {iniciales}
              </span>
              <span className="usuario__datos">
                <strong>{usuario?.nombre}</strong>
                <small>{esAdmin ? 'Administrador' : 'Usuario'}</small>
              </span>
            </div>
            <button
              type="button"
              className="boton-icono"
              onClick={cerrarSesion}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <IconLogout width="19" height="19" />
            </button>
          </div>
        </aside>

        <main id="contenido" className="contenido" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </>
  );
}
