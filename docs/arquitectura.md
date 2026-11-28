# Arquitectura

## Visión general

La aplicación sigue una arquitectura cliente-servidor en tres capas. El frontend es una aplicación de una sola página construida con React y Vite. El backend expone una API REST con Express. La persistencia se resuelve con PostgreSQL. Un servicio adicional consume la API pública de Nager.Date para obtener días festivos.

```text
┌──────────────────────────┐        HTTPS/JSON        ┌──────────────────────────┐
│  Navegador               │  ─────────────────────►  │  API REST (Express)      │
│  React + Vite            │  ◄─────────────────────  │  JWT · roles · validación│
└──────────────────────────┘                          └────────────┬─────────────┘
                                                                   │ SQL parametrizado
                                                                   ▼
                                                      ┌──────────────────────────┐
                                                      │  PostgreSQL 16           │
                                                      │  usuarios · tareas       │
                                                      └──────────────────────────┘
                                                                   ▲
                                                                   │ caché 1 h
                                                      ┌────────────┴─────────────┐
                                                      │  Nager.Date (API externa)│
                                                      └──────────────────────────┘
```

## Capas del backend

| Capa | Responsabilidad |
| --- | --- |
| `routes/` | Declara las rutas y aplica middlewares de autenticación y rol. |
| `controllers/` | Valida entradas, aplica reglas de negocio y construye respuestas. |
| `services/` | Integra la API externa, normaliza datos y administra la caché. |
| `middlewares/` | Verifica JWT, autoriza roles, limita intentos y centraliza errores. |
| `config/` | Carga variables de entorno y administra el pool de conexiones. |
| `utils/` | Errores tipados, validadores y almacén de tokens revocados. |

Las rutas no contienen lógica de negocio. Los controladores no escriben SQL fuera de las consultas necesarias y siempre usan parámetros. La conexión se reutiliza mediante un pool de `pg`.

## Flujo de autenticación

1. El usuario envía correo y contraseña a `POST /api/auth/login`.
2. El backend busca la cuenta, compara la contraseña con bcrypt y genera un JWT.
3. El token incluye `id`, `nombre`, `correo`, `rol`, un identificador único `jti` y expiración de dos horas.
4. El frontend guarda el token en `localStorage` y lo envía en el encabezado `Authorization: Bearer <token>`.
5. En cada petición protegida, `verificarToken` valida la firma, la expiración y que el `jti` no esté revocado.
6. `verificarRol('admin')` protege las rutas administrativas.
7. Al cerrar sesión, el `jti` se guarda en un almacén en memoria hasta su expiración. Las peticiones posteriores con ese token reciben 401.

El frontend centraliza las peticiones en `src/api.js`. Si una respuesta protegida devuelve 401, dispara el evento `sesion-expirada`; el contexto de autenticación limpia la sesión y el usuario vuelve al login.

## Flujo de tareas

- Un usuario normal solo consulta y modifica tareas cuyo `usuario_id` coincide con su identidad.
- Un administrador consulta todas las tareas y puede filtrar por `usuario_id`.
- `obtenerTareaAutorizada` concentra la comprobación de existencia y propiedad antes de leer, actualizar o eliminar.
- La lista aplica filtros dinámicos, ordenamiento permitido y paginación con `LIMIT` y `OFFSET` calculados en el servidor.
- El resumen agrega conteos por estado y tareas vencidas con `CURDATE()`.

## Flujo de la API externa

1. El controlador valida año y país.
2. El servicio consulta la caché en memoria con clave `PAIS-AÑO` y vigencia de una hora.
3. Si no hay caché, llama a Nager.Date con un límite de seis segundos.
4. Normaliza la respuesta a un contrato propio: fecha, nombre local, nombre original y tipos traducidos.
5. Si la API falla, devuelve un error descriptivo (502, 504 o 404) sin afectar el resto de la aplicación.
6. La caché se limita a 60 entradas y elimina la más antigua cuando se llena.

## Frontend

| Elemento | Función |
| --- | --- |
| `AuthContext` | Mantiene la sesión, valida el perfil al cargar y cierra sesión. |
| `ProtectedRoute` | Redirige al login y restringe rutas administrativas. |
| `AppShell` | Barra lateral, navegación, identidad y salida. |
| `Dashboard` | Lista, filtros, paginación, resumen y acciones CRUD. |
| `TaskForm` | Alta y edición con validación local. |
| `ConfirmDialog` | Confirmación de acciones destructivas. |
| `Toast` | Avisos no bloqueantes con `aria-live`. |
| `Feriados` | Consulta de la API externa agrupada por mes. |
| `Usuarios` | Administración de roles con protección del rol propio. |

El estado de filtros y paginación vive en la URL mediante `useSearchParams`. Esto permite compartir enlaces, recargar sin perder el contexto y usar los botones del navegador.

## Decisiones de diseño

- **Roles en la tabla de usuarios:** una restricción `CHECK (rol IN ('admin','usuario'))` evita una tabla adicional para dos valores estables.
- **Revocación en memoria:** suficiente para una instancia académica. En producción con varias instancias se sustituiría por Redis o una tabla de sesiones.
- **Caché en memoria:** reduce llamadas a la API externa y demuestra el manejo de dependencias externas sin agregar infraestructura.
- **Sin comentarios en el código:** el proyecto se entrega con nombres descriptivos y código legible, según la consigna.
- **CSS propio:** evita dependencias de interfaz, permite controlar accesibilidad y mantiene un paquete pequeño (20.85 kB de CSS comprimido a 5.16 kB).
- **Mensajes en español:** toda la interfaz, la API y la documentación usan español.

## Estructura de archivos relevante

```text
backend/
├── app.js                         Configuración de Express y montaje de rutas
├── server.js                      Arranque, conexión y cierre ordenado
├── config/db.js                   Pool de PostgreSQL y consultas
├── config/env.js                  Validación de variables obligatorias
├── controllers/authController.js  Registro, login, perfil y logout
├── controllers/tareaController.js CRUD, filtros, paginación y resumen
├── controllers/usuarioController.js Listado y cambio de rol
├── controllers/externaController.js Países y feriados
├── middlewares/authMiddleware.js  Verificación de JWT y roles
├── middlewares/rateLimit.js       Límite de intentos por IP y correo
├── middlewares/errorHandler.js    Respuestas de error homogéneas
├── services/externaService.js     Nager.Date, normalización y caché
└── utils/                         Errores, validadores y tokens revocados
```

## Manejo de errores

Todos los errores de la API comparten la forma:

```json
{
  "error": true,
  "codigo": "SOLICITUD_INVALIDA",
  "mensaje": "Datos de la tarea inválidos.",
  "detalles": ["El título debe tener entre 3 y 150 caracteres."]
}
```

Los errores esperados se lanzan con `ApiError` y los captura el middleware central. Los errores inesperados se registran en el servidor y se responden como 500 sin exponer detalles internos en producción.

## Consideraciones de escalabilidad

- El pool de conexiones limita y reutiliza conexiones.
- La paginación evita cargar listas completas.
- Los índices cubren correo, usuario, estado y fecha límite.
- La caché de feriados reduce el tiempo de respuesta y el consumo de la API externa.
- Para varias instancias se requiere mover la revocación de tokens y la caché a un almacén compartido.
