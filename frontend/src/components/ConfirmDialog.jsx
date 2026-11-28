import { Modal } from './Modal';

export function ConfirmDialog({ abierto, titulo, mensaje, cargando, onConfirmar, onCancelar }) {
  return (
    <Modal abierto={abierto} titulo={titulo} onCerrar={onCancelar} ancho="440px">
      <p className="confirmacion__texto">{mensaje}</p>
      <div className="modal__acciones">
        <button type="button" className="boton boton--fantasma" onClick={onCancelar} disabled={cargando}>
          Cancelar
        </button>
        <button type="button" className="boton boton--peligro" onClick={onConfirmar} disabled={cargando}>
          {cargando ? 'Eliminando…' : 'Eliminar tarea'}
        </button>
      </div>
    </Modal>
  );
}
