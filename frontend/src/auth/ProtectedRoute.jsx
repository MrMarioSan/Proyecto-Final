import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function RutaProtegida({ soloAdmin = false, children }) {
  const { usuario, cargando, esAdmin } = useAuth();

  if (cargando) {
    return (
      <div className="pantalla-carga" role="status" aria-live="polite">
        <span className="cargador" aria-hidden="true" />
        <p>Comprobando sesión…</p>
      </div>
    );
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (soloAdmin && !esAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
}
