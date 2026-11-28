import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { RutaProtegida } from './auth/ProtectedRoute';
import { Dashboard } from './pages/Dashboard';
import { Feriados } from './pages/Feriados';
import { Login } from './pages/Login';
import { NotFound } from './pages/NotFound';
import { Register } from './pages/Register';
import { Usuarios } from './pages/Usuarios';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Register />} />

      <Route
        element={
          <RutaProtegida>
            <AppShell />
          </RutaProtegida>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/feriados" element={<Feriados />} />
        <Route
          path="/usuarios"
          element={
            <RutaProtegida soloAdmin>
              <Usuarios />
            </RutaProtegida>
          }
        />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
