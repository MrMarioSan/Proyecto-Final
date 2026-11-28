import { useEffect, useState } from 'react';
import { api } from '../api';
import { Modal } from './Modal';
import { useToast } from './Toast';

const VACIA = {
  titulo: '',
  descripcion: '',
  estado: 'Pendiente',
  prioridad: 'Media',
  fecha_limite: ''
};

export function TaskForm({ abierto, tarea, onCerrar, onGuardado }) {
  const [formulario, setFormulario] = useState(VACIA);
  const [errores, setErrores] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const mostrarAviso = useToast();

  useEffect(() => {
    if (!abierto) return;
    setErrores([]);
    setFormulario(
      tarea
        ? {
            titulo: tarea.titulo || '',
            descripcion: tarea.descripcion || '',
            estado: tarea.estado || 'Pendiente',
            prioridad: tarea.prioridad || 'Media',
            fecha_limite: tarea.fecha_limite ? String(tarea.fecha_limite).slice(0, 10) : ''
          }
        : VACIA
    );
  }, [abierto, tarea]);

  const cambiar = (campo) => (evento) => {
    setFormulario((actual) => ({ ...actual, [campo]: evento.target.value }));
  };

  const enviar = async (evento) => {
    evento.preventDefault();

    const locales = [];

    if (formulario.titulo.trim().length < 3) {
      locales.push('El título debe tener al menos 3 caracteres.');
    }

    if (formulario.titulo.length > 150) {
      locales.push('El título no puede superar los 150 caracteres.');
    }

    if (formulario.descripcion.length > 2000) {
      locales.push('La descripción no puede superar los 2000 caracteres.');
    }

    if (locales.length > 0) {
      setErrores(locales);
      return;
    }

    setEnviando(true);
    setErrores([]);

    const cuerpo = {
      titulo: formulario.titulo.trim(),
      descripcion: formulario.descripcion.trim(),
      estado: formulario.estado,
      prioridad: formulario.prioridad,
      fecha_limite: formulario.fecha_limite || null
    };

    try {
      const datos = tarea
        ? await api(`/tareas/${tarea.id}`, { metodo: 'PUT', cuerpo })
        : await api('/tareas', { metodo: 'POST', cuerpo });

      mostrarAviso(tarea ? 'Tarea actualizada.' : 'Tarea creada.');
      onGuardado(datos.tarea);
      onCerrar();
    } catch (error) {
      setErrores(error.detalles?.length ? error.detalles : [error.message]);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal
      abierto={abierto}
      titulo={tarea ? 'Editar tarea' : 'Nueva tarea'}
      descripcion={
        tarea ? 'Ajusta los datos y guarda los cambios.' : 'Describe el pendiente y define su prioridad.'
      }
      onCerrar={onCerrar}
    >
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
          <label htmlFor="titulo">Título</label>
          <input
            id="titulo"
            name="titulo"
            type="text"
            value={formulario.titulo}
            onChange={cambiar('titulo')}
            maxLength={150}
            placeholder="Ej. Preparar la presentación del lunes…"
            aria-invalid={errores.length > 0 && formulario.titulo.trim().length < 3}
            data-autofocus
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="descripcion">Descripción</label>
          <textarea
            id="descripcion"
            name="descripcion"
            rows={3}
            value={formulario.descripcion}
            onChange={cambiar('descripcion')}
            maxLength={2000}
            placeholder="Detalles, enlaces o criterios para completarla…"
          />
        </div>

        <div className="formulario__fila">
          <div className="campo">
            <label htmlFor="estado">Estado</label>
            <select id="estado" name="estado" value={formulario.estado} onChange={cambiar('estado')}>
              <option value="Pendiente">Pendiente</option>
              <option value="En Proceso">En proceso</option>
              <option value="Completada">Completada</option>
            </select>
          </div>

          <div className="campo">
            <label htmlFor="prioridad">Prioridad</label>
            <select
              id="prioridad"
              name="prioridad"
              value={formulario.prioridad}
              onChange={cambiar('prioridad')}
            >
              <option value="Baja">Baja</option>
              <option value="Media">Media</option>
              <option value="Alta">Alta</option>
            </select>
          </div>
        </div>

        <div className="campo">
          <label htmlFor="fecha_limite">Fecha límite</label>
          <input
            id="fecha_limite"
            name="fecha_limite"
            type="date"
            value={formulario.fecha_limite}
            onChange={cambiar('fecha_limite')}
          />
          <p className="campo__ayuda">Opcional. Úsala para detectar tareas vencidas.</p>
        </div>

        <div className="modal__acciones">
          <button type="button" className="boton boton--fantasma" onClick={onCerrar} disabled={enviando}>
            Cancelar
          </button>
          <button type="submit" className="boton boton--primario" disabled={enviando}>
            {enviando ? 'Guardando…' : tarea ? 'Guardar cambios' : 'Crear tarea'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
