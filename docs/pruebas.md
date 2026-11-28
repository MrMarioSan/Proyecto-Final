# Pruebas

## Estrategia

El proyecto combina tres niveles de verificación:

1. **Pruebas automatizadas de API** con Jest y Supertest. Ejercitan las rutas HTTP reales de Express y sustituyen la capa de base de datos por un doble controlado, de modo que no se necesita PostgreSQL para ejecutarlas.
2. **Verificación de la API en ejecución** con un guion de humo de 18 comprobaciones contra la API publicada en Render.
3. **Pruebas manuales de interfaz** en navegador: autenticación, CRUD, filtros, paginación, roles, API externa, diseño adaptable y accesibilidad.

## Herramientas

- Jest 30.
- Supertest 7.
- bcryptjs para generar hashes reales en las pruebas de login.
- jsonwebtoken para firmar tokens de prueba.
- Doble de `config/db` con `jest.mock`.

## Ejecución

```bash
cd backend
npm test
```

Resultado:

```text
Test Suites: 5 passed, 5 total
Tests:       49 passed, 49 total
Snapshots:   0 total
Time:        2.8 s
```

Cobertura:

```bash
npm run test:coverage
```

| Ámbito | Sentencias | Ramas | Funciones | Líneas |
| --- | --- | --- | --- | --- |
| Total | 87.59 % | 76.7 % | 98 % | 88.11 % |
| Controladores | 90.07 % | 81.69 % | 100 % | 89.87 % |
| Middlewares | 78.18 % | 60 % | 100 % | 77.77 % |
| Servicios | 90 % | 80.76 % | 100 % | 91.3 % |
| Utilidades | 83.33 % | 68.57 % | 92.85 % | 87.5 % |

## Casos automatizados

### `tests/auth.test.js` (10 casos)

- Registro con datos inválidos devuelve 400 y tres detalles.
- Registro con correo existente devuelve 409.
- Registro válido devuelve 201 con rol `usuario`.
- Login con correo mal formado devuelve 400.
- Login con contraseña incorrecta devuelve 401.
- Login válido devuelve token y datos del usuario.
- Perfil sin token devuelve 401.
- Perfil autenticado devuelve la cuenta.
- Logout revoca el token; reutilizarlo devuelve 401.
- Ruta inexistente devuelve 404 con formato JSON.

### `tests/db.test.js` (4 casos)

- Conversión de marcadores `?` en `$1, $2, ...`.
- Las consultas devuelven filas con `rowCount` y `affectedRows`.
- Las inserciones con `RETURNING` exponen `insertId`.
- Las actualizaciones sin filas devuelven `affectedRows: 0`.

### `tests/tareas.test.js` (17 casos)

- Listado sin token devuelve 401.
- El listado de un usuario filtra por su identificador.
- Paginación correcta con `pagina=2&limite=2` y `LIMIT 2 OFFSET 2`.
- Filtros combinados de estado, prioridad y búsqueda.
- Ordenamiento por prioridad en la consulta.
- Estado inválido devuelve 400.
- El administrador consulta todas las tareas y filtra por `usuario_id`.
- Título demasiado corto devuelve 400 sin tocar la base.
- Creación válida devuelve 201 con los parámetros esperados.
- Identificador no numérico devuelve 400.
- Lectura de tarea ajena devuelve 403.
- El administrador lee cualquier tarea.
- Tarea inexistente devuelve 404.
- Actualización propia aplica el cambio.
- Actualización ajena devuelve 403 sin ejecutar `UPDATE`.
- Cuerpo vacío devuelve 400.
- Eliminación propia devuelve 200; la ajena devuelve 403.
- Resumen calcula totales por estado y vencidas.

### `tests/usuarios.test.js` (7 casos)

- Un usuario normal recibe 403 en el listado.
- El administrador obtiene las cuentas con su total de tareas.
- Rol no permitido devuelve 400.
- Identificador inválido devuelve 400.
- El administrador no puede cambiar su propio rol (409).
- Cambio de rol de otra cuenta devuelve 200.
- Cuenta inexistente devuelve 404.

### `tests/externa.test.js` (11 casos)

- Catálogo de países público.
- Feriados sin token devuelve 401.
- Normalización de nombres y traducción de tipos.
- Segunda consulta usa caché y no repite `fetch`.
- Tiempo agotado devuelve 504.
- Sin conexión devuelve 502.
- Respuesta 404 de la API se propaga como 404.
- Error HTTP 500 se traduce a 502.
- JSON inválido devuelve 502.
- Respuesta que no es arreglo devuelve 502.
- Año y país inválidos devuelven 400 antes de llamar a la API.

## Verificación de la API en ejecución

Guion de humo ejecutado contra la API publicada en Render y su PostgreSQL real. 18 de 18 comprobaciones correctas:

- Salud y conexión a la base en producción.
- Login de usuario y de administrador.
- Listado con filtros y paginación.
- Creación, lectura, actualización y eliminación de una tarea.
- Resumen de tareas.
- Validación de título y de estado.
- Rechazo sin token (401).
- Rechazo de usuario normal en rutas de administrador (403).
- Feriados desde Nager.Date y validación de año.
- Logout con revocación efectiva.

## Verificación en el entorno publicado

- Aplicación: https://taskmanager-web-jhtw.onrender.com
- API: https://taskmanager-api-6s1h.onrender.com/api

Comprobaciones realizadas sobre el despliegue:

- `GET /api/health` responde 200 con `baseDatos: "conectada"` y `entorno: "production"`.
- El login de la cuenta demo devuelve 200 y el dashboard muestra 5 tareas y los contadores 5/3/1/1.
- La creación y eliminación de una tarea desde la interfaz actualiza la lista y el resumen.
- La página de feriados muestra 9 días festivos de México en 2026 desde Nager.Date.
- La cuenta administrador ve el menú Usuarios, la tabla de cuentas y su propio rol deshabilitado.
- La consola del navegador no registra errores ni advertencias.
- El backend ejecutó `scripts/setupDb.js` al iniciar y dejó PostgreSQL con las tablas y los datos demo.

## Pruebas manuales de interfaz

| Área | Verificación | Resultado |
| --- | --- | --- |
| Login | Credenciales correctas e incorrectas, cuentas demo | Correcto |
| Registro | Validación local, alta y acceso automático | Correcto |
| Sesión | Cierre de sesión, token eliminado, redirección | Correcto |
| Sesión inválida | Token alterado limpia la sesión y vuelve al login | Correcto |
| Creación de tarea | Modal, validación, toast y actualización de la lista | Correcto |
| Edición de tarea | Carga de datos, cambio de prioridad y guardado | Correcto |
| Finalización y reapertura | Cambio de estado, tachado y contadores | Correcto |
| Eliminación de tarea | Diálogo de confirmación y actualización del resumen | Correcto |
| Filtros | Estado, prioridad, limpiar y URL sincronizada | Correcto |
| Búsqueda | Retardo de 400 ms, URL y persistencia al recargar | Correcto |
| Orden | Prioridad alta primero y resto de criterios | Correcto |
| Paginación | 10 tareas en dos páginas, resumen 1–8 y 9–10 | Correcto |
| Roles | Menú de administrador, tabla de usuarios y cambio de rol | Correcto |
| Ruta protegida | Usuario normal en `/usuarios` vuelve al inicio | Correcto |
| Feriados | México 2026, cambio a Estados Unidos y 2027 | Correcto |
| API externa | País inexistente devuelve mensaje amigable | Correcto |
| Diseño adaptable | 390 px: una columna, navegación horizontal, sin desbordes | Correcto |
| Accesibilidad | Etiquetas, nombres accesibles, foco visible y contraste AA | Correcto |

## Accesibilidad

Se auditó el contraste real de todos los nodos de texto visibles en las páginas de login, tareas, feriados y usuarios. Tras ajustar tres tokens de color, no quedan combinaciones por debajo de 4.5:1 para texto normal ni de 3:1 para texto grande.

También se comprobó:

- Un solo `h1` por página.
- Enlace para saltar al contenido.
- Etiquetas asociadas a todos los campos.
- Botones de icono con `aria-label`.
- Diálogos con `role="dialog"`, `aria-modal` y atrapar el foco.
- Avisos con `aria-live`.
- Foco visible con `:focus-visible`.
- Respeto a `prefers-reduced-motion`.
- Objetivos táctiles de al menos 24 px en la vista móvil.

## Limitaciones

- Las pruebas automatizadas simulan la base de datos; la integración real se cubrió con el guion de humo.
- La revocación de tokens y la caché de feriados viven en memoria y no se comparten entre instancias.
- No se incluyen pruebas end-to-end con navegador automatizado; la interfaz se verificó de forma manual y con inspección del DOM.
