import { useEffect, useState } from 'react';
import { api } from '../api';
import { IconArrowUpRight, IconCalendar, IconExternal } from '../components/Icons';

const ANIO_ACTUAL = new Date().getFullYear();

const enMayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

const fechaLarga = (fecha) =>
  enMayuscula(
    new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).format(
      new Date(`${fecha}T00:00:00`)
    )
  );

const nombreMes = (clave) =>
  enMayuscula(
    new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' }).format(
      new Date(`${clave}-01T00:00:00`)
    )
  );

export function Feriados() {
  const [paises, setPaises] = useState([{ codigo: 'MX', nombre: 'México' }]);
  const [pais, setPais] = useState('MX');
  const [anio, setAnio] = useState(ANIO_ACTUAL);
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let activo = true;

    api('/externa/paises', { conToken: false })
      .then((respuesta) => {
        if (activo && Array.isArray(respuesta.datos) && respuesta.datos.length > 0) {
          setPaises(respuesta.datos);
        }
      })
      .catch(() => {});

    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    let activo = true;

    setCargando(true);
    setError(null);

    api(`/externa/feriados?anio=${anio}&pais=${pais}`)
      .then((respuesta) => {
        if (activo) setDatos(respuesta);
      })
      .catch((fallo) => {
        if (activo) {
          setDatos(null);
          setError(fallo);
        }
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [pais, anio, intento]);

  const grupos = datos
    ? Object.entries(
        datos.festivos.reduce((acumulado, festivo) => {
          const mes = festivo.fecha.slice(0, 7);
          if (!acumulado[mes]) acumulado[mes] = [];
          acumulado[mes].push(festivo);
          return acumulado;
        }, {})
      )
    : [];

  const nombrePais = paises.find((opcion) => opcion.codigo === pais)?.nombre || pais;

  return (
    <>
      <header className="encabezado">
        <div>
          <h1>Días festivos</h1>
          <p className="encabezado__fecha">
            Consulta los feriados oficiales de México y de otros países; México aparece seleccionado
            por defecto.
          </p>
        </div>
        <a
          className="boton boton--fantasma boton--pequeno"
          href="https://date.nager.at"
          target="_blank"
          rel="noreferrer"
        >
          Nager.Date
          <IconExternal width="16" height="16" aria-hidden="true" />
        </a>
      </header>

      <section className="panel" aria-labelledby="feriados-titulo">
        <div className="panel__cabecera panel__cabecera--feriados">
          <h2 id="feriados-titulo">Calendario oficial</h2>
          <div className="barra-filtros">
            <div className="filtro">
              <label htmlFor="pais">País</label>
              <select id="pais" value={pais} onChange={(evento) => setPais(evento.target.value)}>
                {paises.map((opcion) => (
                  <option key={opcion.codigo} value={opcion.codigo}>
                    {opcion.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="filtro">
              <label htmlFor="anio">Año</label>
              <select
                id="anio"
                value={anio}
                onChange={(evento) => setAnio(Number(evento.target.value))}
              >
                {[ANIO_ACTUAL - 1, ANIO_ACTUAL, ANIO_ACTUAL + 1, ANIO_ACTUAL + 2].map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {opcion}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="boton boton--fantasma boton--pequeno"
              onClick={() => setIntento((valor) => valor + 1)}
            >
              Actualizar
            </button>
          </div>
        </div>

        {datos && !cargando ? (
          <p className="feriados__fuente">
            {datos.total} {datos.total === 1 ? 'día festivo' : 'días festivos'} en {nombrePais} durante{' '}
            {anio}. Fuente: {datos.fuente}.
            {datos.cacheado ? <span className="insignia insignia--cache">Guardado en caché</span> : null}
          </p>
        ) : null}

        {error ? (
          <div className="estado-vacio" role="alert">
            <IconCalendar width="26" height="26" aria-hidden="true" />
            <h3>No se pudieron obtener los días festivos</h3>
            <p>{error.message}</p>
            <button
              type="button"
              className="boton boton--primario"
              onClick={() => setIntento((valor) => valor + 1)}
            >
              Reintentar
            </button>
          </div>
        ) : cargando ? (
          <div className="cargando-lista" role="status" aria-live="polite">
            <span className="sr-only">Consultando la API externa…</span>
            <div className="esqueleto" aria-hidden="true" />
            <div className="esqueleto" aria-hidden="true" />
            <div className="esqueleto" aria-hidden="true" />
          </div>
        ) : datos && datos.festivos.length === 0 ? (
          <div className="estado-vacio">
            <IconCalendar width="28" height="28" aria-hidden="true" />
            <h3>Sin feriados registrados</h3>
            <p>La API no devolvió días festivos para ese país y año.</p>
          </div>
        ) : (
          <div className="feriados">
            {grupos.map(([mes, lista]) => (
              <section key={mes} className="grupo-mes" aria-label={nombreMes(mes)}>
                <h3 className="grupo-mes__titulo">{nombreMes(mes)}</h3>
                <ul className="feriados__lista">
                  {lista.map((festivo, indice) => (
                    <li key={`${festivo.fecha}-${festivo.nombreOriginal}-${indice}`} className="feriado">
                      <span className="feriado__dia" aria-hidden="true">
                        {festivo.fecha.slice(8, 10)}
                      </span>
                      <div className="feriado__info">
                        <p className="feriado__nombre">{festivo.nombre}</p>
                        <p className="feriado__detalle">
                          {fechaLarga(festivo.fecha)}
                          {festivo.tipo ? ` · ${festivo.tipo}` : ''}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </section>

      <aside className="nota-api">
        <IconArrowUpRight width="18" height="18" aria-hidden="true" />
        <p>
          Los feriados vienen de la API externa Nager.Date. Si la consulta falla, la aplicación
          muestra el error y te permite reintentar sin afectar tus tareas.
        </p>
      </aside>
    </>
  );
}
