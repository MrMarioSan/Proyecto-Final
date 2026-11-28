import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  IconAlert,
  IconCalendar,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconEdit,
  IconInbox,
  IconPlus,
  IconSearch,
  IconTrash
} from '../components/Icons';
import { TaskForm } from '../components/TaskForm';
import { useToast } from '../components/Toast';

const ESTADOS = ['Pendiente', 'En Proceso', 'Completada'];
const PRIORIDADES = ['Baja', 'Media', 'Alta'];

const claseEstado = {
  Pendiente: 'pendiente',
  'En Proceso': 'proceso',
  Completada: 'completada'
};

const fechaCorta = (fecha) => {
  if (!fecha) return null;
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' }).format(
    new Date(`${fecha}T00:00:00`)
  );
};

const estaVencida = (tarea) =>
  Boolean(tarea.fecha_limite) &&
  tarea.estado !== 'Completada' &&
  new Date(`${tarea.fecha_limite}T23:59:59`) < new Date();

const rangoPaginas = (pagina, totalPaginas) => {
  const inicio = Math.max(1, Math.min(pagina - 2, totalPaginas - 4));
  const fin = Math.min(totalPaginas, inicio + 4);
  const numeros = [];

  for (let numero = inicio; numero <= fin; numero += 1) {
    numeros.push(numero);
  }

  return numeros;
};

function Paginacion({ paginacion, onCambiar }) {
  const { pagina, limite, total, totalPaginas } = paginacion;
  const desde = total === 0 ? 0 : (pagina - 1) * limite + 1;
  const hasta = Math.min(pagina * limite, total);

  return (
    <nav className="paginacion" aria-label="Paginación de tareas">
      <p className="paginacion__resumen">
        Mostrando {desde}–{hasta} de {total}
      </p>
      <div className="paginacion__controles">
        <button
          type="button"
          className="boton-pagina"
          onClick={() => onCambiar(pagina - 1)}
          disabled={pagina <= 1}
          aria-label="Página anterior"
        >
          <IconChevronLeft width="17" height="17" />
        </button>
        {rangoPaginas(pagina, totalPaginas).map((numero) => (
          <button
            key={numero}
            type="button"
            className={`boton-pagina${numero === pagina ? ' boton-pagina--activo' : ''}`}
            onClick={() => onCambiar(numero)}
            aria-label={`Página ${numero}`}
            aria-current={numero === pagina ? 'page' : undefined}
          >
            {numero}
          </button>
        ))}
        <button
          type="button"
          className="boton-pagina"
          onClick={() => onCambiar(pagina + 1)}
          disabled={pagina >= totalPaginas}
          aria-label="Página siguiente"
        >
          <IconChevronRight width="17" height="17" />
        </button>
      </div>
    </nav>
  );
}

export function Dashboard() {
  const { esAdmin } = useAuth();
  const mostrarAviso = useToast();
  const [params, setParams] = useSearchParams();

  const filtros = {
    estado: params.get('estado') || '',
    prioridad: params.get('prioridad') || '',
    buscar: params.get('buscar') || '',
    orden: params.get('orden') || 'reciente',
    pagina: Number(params.get('pagina')) || 1
  };

  const [texto, setTexto] = useState(filtros.buscar);
  const [datos, setDatos] = useState({ datos: [], paginacion: { pagina: 1, limite: 8, total: 0, totalPaginas: 1 } });
  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [recarga, setRecarga] = useState(0);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [tareaEditando, setTareaEditando] = useState(null);
  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [actualizandoId, setActualizandoId] = useState(null);

  const aplicar = useCallback(
    (cambios) => {
      const siguiente = new URLSearchParams(params);

      Object.entries(cambios).forEach(([clave, valor]) => {
        if (valor === '' || valor === null || valor === undefined) {
          siguiente.delete(clave);
          return;
        }

        if (clave === 'pagina' && Number(valor) === 1) {
          siguiente.delete(clave);
          return;
        }

        siguiente.set(clave, String(valor));
      });

      setParams(siguiente, { replace: true });
    },
    [params, setParams]
  );

  useEffect(() => {
    setTexto(filtros.buscar);
  }, [filtros.buscar]);

  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      if (texto !== filtros.buscar) {
        aplicar({ buscar: texto, pagina: 1 });
      }
    }, 400);

    return () => window.clearTimeout(temporizador);
  }, [texto, filtros.buscar, aplicar]);

  useEffect(() => {
    let activo = true;
    const consulta = new URLSearchParams();

    if (filtros.estado) consulta.set('estado', filtros.estado);
    if (filtros.prioridad) consulta.set('prioridad', filtros.prioridad);
    if (filtros.buscar) consulta.set('buscar', filtros.buscar);
    consulta.set('orden', filtros.orden);
    consulta.set('pagina', String(filtros.pagina));
    consulta.set('limite', '8');

    setCargando(true);
    setError(null);

    Promise.all([api(`/tareas?${consulta.toString()}`), api('/tareas/resumen')])
      .then(([lista, resumenTareas]) => {
        if (!activo) return;
        setDatos(lista);
        setResumen(resumenTareas.resumen);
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
  }, [filtros.estado, filtros.prioridad, filtros.buscar, filtros.orden, filtros.pagina, recarga]);

  const recargar = () => setRecarga((valor) => valor + 1);

  const hayFiltros = Boolean(filtros.estado || filtros.prioridad || filtros.buscar || filtros.orden !== 'reciente');

  const abrirNueva = () => {
    setTareaEditando(null);
    setFormularioAbierto(true);
  };

  const abrirEdicion = (tarea) => {
    setTareaEditando(tarea);
    setFormularioAbierto(true);
  };

  const alternarEstado = async (tarea) => {
    const nuevoEstado = tarea.estado === 'Completada' ? 'Pendiente' : 'Completada';
    setActualizandoId(tarea.id);

    try {
      await api(`/tareas/${tarea.id}`, { metodo: 'PUT', cuerpo: { estado: nuevoEstado } });
      mostrarAviso(nuevoEstado === 'Completada' ? 'Tarea completada.' : 'Tarea reabierta.');
      recargar();
    } catch (fallo) {
      mostrarAviso(fallo.message, 'error');
    } finally {
      setActualizandoId(null);
    }
  };

  const eliminar = async () => {
    if (!porEliminar) return;
    setEliminando(true);

    try {
      await api(`/tareas/${porEliminar.id}`, { metodo: 'DELETE' });
      mostrarAviso('Tarea eliminada.');
      setPorEliminar(null);

      if (datos.datos.length === 1 && filtros.pagina > 1) {
        aplicar({ pagina: filtros.pagina - 1 });
      } else {
        recargar();
      }
    } catch (fallo) {
      mostrarAviso(fallo.message, 'error');
    } finally {
      setEliminando(false);
    }
  };

  const fechaHoy = new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(new Date());

  const conteos = resumen?.porEstado || { Pendiente: 0, 'En Proceso': 0, Completada: 0 };

  return (
    <>
      <header className="encabezado">
        <div>
          <h1>Tus tareas</h1>
          <p className="encabezado__fecha">
            {fechaHoy.charAt(0).toUpperCase() + fechaHoy.slice(1)}
          </p>
        </div>
        <div className="encabezado__acciones">
          {resumen?.vencidas > 0 ? (
            <span className="chip-vencidas">
              <IconAlert width="16" height="16" aria-hidden="true" />
              {resumen.vencidas} {resumen.vencidas === 1 ? 'vencida' : 'vencidas'}
            </span>
          ) : null}
          <button type="button" className="boton boton--primario" onClick={abrirNueva}>
            <IconPlus width="18" height="18" aria-hidden="true" />
            Nueva tarea
          </button>
        </div>
      </header>

      {esAdmin ? (
        <p className="nota-admin">Vista de administrador: ves las tareas de todos los usuarios.</p>
      ) : null}

      <section className="tira-stats" aria-label="Resumen de tareas">
        <div className="stat">
          <span className="stat__etiqueta">Total</span>
          <span className="stat__valor">{resumen?.total ?? '—'}</span>
        </div>
        <div className="stat">
          <span className="stat__etiqueta">Pendientes</span>
          <span className="stat__valor">{conteos.Pendiente}</span>
        </div>
        <div className="stat">
          <span className="stat__etiqueta">En proceso</span>
          <span className="stat__valor">{conteos['En Proceso']}</span>
        </div>
        <div className="stat">
          <span className="stat__etiqueta">Completadas</span>
          <span className="stat__valor">{conteos.Completada}</span>
        </div>
      </section>

      <section className="panel" aria-labelledby="lista-titulo">
        <div className="panel__cabecera">
          <h2 id="lista-titulo">Lista de tareas</h2>
          <div className="barra-filtros" role="search">
            <div className="buscador">
              <IconSearch width="18" height="18" aria-hidden="true" />
              <label className="sr-only" htmlFor="buscar">
                Buscar tareas
              </label>
              <input
                id="buscar"
                type="search"
                value={texto}
                onChange={(evento) => setTexto(evento.target.value)}
                placeholder="Buscar tareas…"
                autoComplete="off"
              />
            </div>

            <div className="filtro">
              <label htmlFor="filtro-estado">Estado</label>
              <select
                id="filtro-estado"
                value={filtros.estado}
                onChange={(evento) => aplicar({ estado: evento.target.value, pagina: 1 })}
              >
                <option value="">Todos</option>
                {ESTADOS.map((estado) => (
                  <option key={estado} value={estado}>
                    {estado}
                  </option>
                ))}
              </select>
            </div>

            <div className="filtro">
              <label htmlFor="filtro-prioridad">Prioridad</label>
              <select
                id="filtro-prioridad"
                value={filtros.prioridad}
                onChange={(evento) => aplicar({ prioridad: evento.target.value, pagina: 1 })}
              >
                <option value="">Todas</option>
                {PRIORIDADES.map((prioridad) => (
                  <option key={prioridad} value={prioridad}>
                    {prioridad}
                  </option>
                ))}
              </select>
            </div>

            <div className="filtro">
              <label htmlFor="filtro-orden">Orden</label>
              <select
                id="filtro-orden"
                value={filtros.orden}
                onChange={(evento) => aplicar({ orden: evento.target.value, pagina: 1 })}
              >
                <option value="reciente">Más recientes</option>
                <option value="antigua">Más antiguas</option>
                <option value="prioridad">Por prioridad</option>
                <option value="limite">Por fecha límite</option>
              </select>
            </div>

            {hayFiltros ? (
              <button
                type="button"
                className="boton boton--fantasma boton--pequeno"
                onClick={() => {
                  setTexto('');
                  setParams(new URLSearchParams(), { replace: true });
                }}
              >
                Limpiar
              </button>
            ) : null}
          </div>
        </div>

        {error ? (
          <div className="estado-vacio" role="alert">
            <IconAlert width="26" height="26" aria-hidden="true" />
            <h3>No se pudieron cargar las tareas</h3>
            <p>{error.message}</p>
            <button type="button" className="boton boton--primario" onClick={recargar}>
              Reintentar
            </button>
          </div>
        ) : cargando ? (
          <div className="cargando-lista" role="status" aria-live="polite">
            <span className="sr-only">Cargando tareas…</span>
            <div className="esqueleto" aria-hidden="true" />
            <div className="esqueleto" aria-hidden="true" />
            <div className="esqueleto" aria-hidden="true" />
          </div>
        ) : datos.datos.length === 0 ? (
          <div className="estado-vacio">
            <IconInbox width="28" height="28" aria-hidden="true" />
            <h3>{hayFiltros ? 'Sin resultados con estos filtros' : 'Todavía no tienes tareas'}</h3>
            <p>
              {hayFiltros
                ? 'Prueba con otro estado, prioridad o término de búsqueda.'
                : 'Crea la primera tarea y empieza a avanzar.'}
            </p>
            {hayFiltros ? (
              <button
                type="button"
                className="boton boton--fantasma"
                onClick={() => {
                  setTexto('');
                  setParams(new URLSearchParams(), { replace: true });
                }}
              >
                Limpiar filtros
              </button>
            ) : (
              <button type="button" className="boton boton--primario" onClick={abrirNueva}>
                Crear la primera tarea
              </button>
            )}
          </div>
        ) : (
          <>
            <ul className="tareas">
              {datos.datos.map((tarea) => (
                <li key={tarea.id} className="tarea">
                  <span
                    className={`tarea__spine tarea__spine--${claseEstado[tarea.estado]}`}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    className={`tarea__check${tarea.estado === 'Completada' ? ' tarea__check--hecho' : ''}`}
                    onClick={() => alternarEstado(tarea)}
                    disabled={actualizandoId === tarea.id}
                    aria-label={
                      tarea.estado === 'Completada'
                        ? `Reabrir ${tarea.titulo}`
                        : `Completar ${tarea.titulo}`
                    }
                    aria-pressed={tarea.estado === 'Completada'}
                  >
                    {tarea.estado === 'Completada' ? <IconCheck width="16" height="16" /> : null}
                  </button>

                  <div className="tarea__cuerpo">
                    <div className="tarea__titulo-fila">
                      <h3 className={tarea.estado === 'Completada' ? 'tarea__titulo tarea__titulo--hecho' : 'tarea__titulo'}>
                        {tarea.titulo}
                      </h3>
                      <span className={`insignia insignia--prioridad-${tarea.prioridad.toLowerCase()}`}>
                        {tarea.prioridad}
                      </span>
                    </div>

                    {tarea.descripcion ? <p className="tarea__descripcion">{tarea.descripcion}</p> : null}

                    <div className="tarea__meta">
                      <span className={`insignia insignia--${claseEstado[tarea.estado]}`}>{tarea.estado}</span>
                      {tarea.fecha_limite ? (
                        <span className={`tarea__fecha${estaVencida(tarea) ? ' tarea__fecha--vencida' : ''}`}>
                          <IconCalendar width="15" height="15" aria-hidden="true" />
                          {fechaCorta(tarea.fecha_limite)}
                          {estaVencida(tarea) ? ' · vencida' : ''}
                        </span>
                      ) : null}
                      {esAdmin ? <span className="tarea__autor">{tarea.usuario_nombre}</span> : null}
                    </div>
                  </div>

                  <div className="tarea__acciones">
                    <button
                      type="button"
                      className="boton-icono"
                      onClick={() => abrirEdicion(tarea)}
                      aria-label={`Editar ${tarea.titulo}`}
                      title="Editar"
                    >
                      <IconEdit width="18" height="18" />
                    </button>
                    <button
                      type="button"
                      className="boton-icono boton-icono--peligro"
                      onClick={() => setPorEliminar(tarea)}
                      aria-label={`Eliminar ${tarea.titulo}`}
                      title="Eliminar"
                    >
                      <IconTrash width="18" height="18" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <Paginacion paginacion={datos.paginacion} onCambiar={(pagina) => aplicar({ pagina })} />
          </>
        )}
      </section>

      <TaskForm
        abierto={formularioAbierto}
        tarea={tareaEditando}
        onCerrar={() => setFormularioAbierto(false)}
        onGuardado={recargar}
      />

      <ConfirmDialog
        abierto={Boolean(porEliminar)}
        titulo="Eliminar tarea"
        mensaje={
          porEliminar
            ? `Se eliminará «${porEliminar.titulo}». Esta acción no se puede deshacer.`
            : ''
        }
        cargando={eliminando}
        onConfirmar={eliminar}
        onCancelar={() => setPorEliminar(null)}
      />
    </>
  );
}
