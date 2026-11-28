import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { IconClose } from './Icons';

export function Modal({ abierto, titulo, descripcion, onCerrar, children, ancho = '560px' }) {
  const dialogo = useRef(null);
  const origen = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;

    origen.current = document.activeElement;
    document.body.classList.add('sin-scroll');

    const temporizador = window.setTimeout(() => {
      const primero = dialogo.current?.querySelector('[data-autofocus]') || dialogo.current;
      primero?.focus();
    }, 30);

    const alPresionar = (evento) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        onCerrar();
        return;
      }

      if (evento.key !== 'Tab' || !dialogo.current) return;

      const enfocables = dialogo.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );

      if (enfocables.length === 0) return;

      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];

      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    };

    document.addEventListener('keydown', alPresionar);

    return () => {
      window.clearTimeout(temporizador);
      document.removeEventListener('keydown', alPresionar);
      document.body.classList.remove('sin-scroll');
      origen.current?.focus?.();
    };
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  return createPortal(
    <div
      className="modal-fondo"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onCerrar();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        aria-describedby={descripcion ? 'modal-descripcion' : undefined}
        ref={dialogo}
        tabIndex={-1}
        style={{ '--modal-ancho': ancho }}
      >
        <div className="modal__cabecera">
          <div>
            <h2 id="modal-titulo">{titulo}</h2>
            {descripcion ? (
              <p id="modal-descripcion" className="modal__descripcion">
                {descripcion}
              </p>
            ) : null}
          </div>
          <button type="button" className="boton-icono" onClick={onCerrar} aria-label="Cerrar ventana">
            <IconClose />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
