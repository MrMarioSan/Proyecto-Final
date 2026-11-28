import { Link } from 'react-router-dom';
import { IconCheck } from '../components/Icons';

export function NotFound() {
  return (
    <div className="no-encontrado">
      <span className="no-encontrado__marca" aria-hidden="true">
        <IconCheck width="22" height="22" />
      </span>
      <p className="no-encontrado__codigo">Error 404</p>
      <h1>Esta página no existe</h1>
      <p>Puede que el enlace esté mal escrito o que la página se haya movido.</p>
      <Link className="boton boton--primario" to="/">
        Volver a mis tareas
      </Link>
    </div>
  );
}
