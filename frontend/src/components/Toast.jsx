import { createContext, useCallback, useContext, useState } from 'react';
import { IconAlert, IconCheck } from './Icons';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [avisos, setAvisos] = useState([]);

  const mostrar = useCallback((mensaje, tipo = 'exito') => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setAvisos((actuales) => [...actuales, { id, mensaje, tipo }]);
    window.setTimeout(() => {
      setAvisos((actuales) => actuales.filter((aviso) => aviso.id !== id));
    }, 4200);
  }, []);

  return (
    <ToastContext.Provider value={mostrar}>
      {children}
      <div className="avisos" aria-live="polite" aria-atomic="false">
        {avisos.map((aviso) => (
          <div key={aviso.id} className={`aviso aviso--${aviso.tipo}`} role="status">
            <span className="aviso__icono" aria-hidden="true">
              {aviso.tipo === 'error' ? <IconAlert width="18" height="18" /> : <IconCheck width="18" height="18" />}
            </span>
            <span>{aviso.mensaje}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const contexto = useContext(ToastContext);

  if (!contexto) {
    throw new Error('useToast debe usarse dentro de ToastProvider');
  }

  return contexto;
}
