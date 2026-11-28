import { Link } from 'react-router-dom';
import { IconCalendar, IconCheck, IconUsers } from './Icons';

export function AuthLayout({ children }) {
  return (
    <div className="auth">
      <section className="auth__marca" aria-label="Presentación">
        <Link to="/" className="marca marca--clara">
          <span className="marca__icono" aria-hidden="true">
            <IconCheck width="18" height="18" />
          </span>
          <span className="marca__texto">
            Tareas
            <small>gestión diaria</small>
          </span>
        </Link>

        <div className="auth__discurso">
          <p className="auth__contexto">Sistema de Gestión de Tareas</p>
          <h1>Cada pendiente, en su lugar.</h1>
          <p className="auth__texto">
            Reúne lo que tienes que hacer, define qué va primero y cierra el día con la lista en
            orden.
          </p>
          <ul className="auth__lista">
            <li>
              <IconCheck width="17" height="17" />
              Crea, edita y completa tareas
            </li>
            <li>
              <IconCalendar width="17" height="17" />
              Prioridades y fechas límite
            </li>
            <li>
              <IconUsers width="17" height="17" />
              Roles de administrador y usuario
            </li>
          </ul>
        </div>

        <p className="auth__pie">Universidad Tecmilenio · Desarrollo Full Stack</p>
      </section>

      <section className="auth__panel">
        <div className="auth__caja">{children}</div>
      </section>
    </div>
  );
}
