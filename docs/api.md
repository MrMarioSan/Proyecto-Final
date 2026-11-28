# API REST

## Convenciones

- URL base local: `http://localhost:3000/api`.
- Formato: JSON con `Content-Type: application/json`.
- Autenticación: encabezado `Authorization: Bearer <token>`.
- Fechas: `AAAA-MM-DD` para `fecha_limite`; marcas de tiempo en formato de PostgreSQL para los campos de auditoría.
- Todos los mensajes están en español.

## Códigos de error

| HTTP | Código | Significado |
| --- | --- | --- |
| 400 | `SOLICITUD_INVALIDA` | Datos faltantes o con formato incorrecto |
| 400 | `JSON_INVALIDO` | Cuerpo que no es JSON válido |
| 401 | `NO_AUTENTICADO` | Token ausente, inválido, expirado o revocado |
| 403 | `PROHIBIDO` | El rol o propietario no permite la operación |
| 404 | `NO_ENCONTRADO` | Recurso inexistente |
| 404 | `RUTA_NO_ENCONTRADA` | Endpoint inexistente |
| 409 | `CONFLICTO` | Correo duplicado o cambio de rol propio |
| 429 | `DEMASIADOS_INTENTOS` | Límite de intentos superado |
| 500 | `ERROR_INTERNO` | Fallo inesperado |
| 502 | `API_EXTERNA_*` | Error de la API externa |
| 504 | `API_EXTERNA_TIMEOUT` | La API externa agotó el tiempo |

Forma general:

```json
{
  "error": true,
  "codigo": "SOLICITUD_INVALIDA",
  "mensaje": "Datos de la tarea inválidos.",
  "detalles": ["El título debe tener entre 3 y 150 caracteres."]
}
```

## Salud

### GET `/api/health`

Comprueba el servidor y la conexión a PostgreSQL.

```bash
curl http://localhost:3000/api/health
```

```json
{
  "estado": "ok",
  "baseDatos": "conectada",
  "entorno": "development",
  "tiempoActivo": 42
}
```

Si PostgreSQL no responde, devuelve 503 con `estado: "degradado"`.

## Autenticación

### POST `/api/auth/register`

El endpoint crea una cuenta con rol `usuario`.

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"nombre":"Ana López","correo":"ana@ejemplo.com","password":"Clave1234"}'
```

Reglas: nombre entre 2 y 100 caracteres, correo válido y no repetido, contraseña de al menos 8 caracteres con letras y números.

Respuesta 201:

```json
{
  "mensaje": "Usuario registrado correctamente.",
  "usuario": { "id": 7, "nombre": "Ana López", "correo": "ana@ejemplo.com", "rol": "usuario" }
}
```

### POST `/api/auth/login`

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"correo":"demo@taskmanager.com","password":"Demo1234!"}'
```

Respuesta 200:

```json
{
  "mensaje": "Sesión iniciada correctamente.",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "usuario": {
    "id": 2,
    "nombre": "Noe Arrevillaga",
    "correo": "demo@taskmanager.com",
    "rol": "usuario"
  }
}
```

Límite: 10 intentos por IP y correo cada 15 minutos. Al superarlo responde 429 con `Retry-After`.

### POST `/api/auth/logout`

Revoca el token actual. Requiere autenticación.

```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer $TOKEN"
```

```json
{ "mensaje": "Sesión cerrada correctamente." }
```

### GET `/api/auth/perfil`

Devuelve la cuenta autenticada.

```bash
curl http://localhost:3000/api/auth/perfil -H "Authorization: Bearer $TOKEN"
```

```json
{
  "usuario": {
    "id": 2,
    "nombre": "Noe Arrevillaga",
    "correo": "demo@taskmanager.com",
    "rol": "usuario",
    "fecha_registro": "2026-11-27T10:00:00.000Z"
  }
}
```

## Tareas

Todas las rutas requieren token. Un usuario solo accede a sus tareas; un administrador accede a todas.

### GET `/api/tareas`

Parámetros opcionales:

| Parámetro | Valores | Descripción |
| --- | --- | --- |
| `estado` | `Pendiente`, `En Proceso`, `Completada` | Filtro por estado |
| `prioridad` | `Baja`, `Media`, `Alta` | Filtro por prioridad |
| `buscar` | texto | Coincidencia en título o descripción |
| `orden` | `reciente`, `antigua`, `prioridad`, `limite` | Ordenamiento |
| `pagina` | entero ≥ 1 | Página solicitada |
| `limite` | entero 1–100 | Tamaño de página (10 por defecto) |
| `usuario_id` | entero | Solo administrador |

```bash
curl "http://localhost:3000/api/tareas?estado=Pendiente&orden=prioridad&pagina=1&limite=8" \
  -H "Authorization: Bearer $TOKEN"
```

```json
{
  "datos": [
    {
      "id": 3,
      "titulo": "Pruebas funcionales del CRUD",
      "descripcion": "Validar crear, listar, editar y eliminar tareas.",
      "estado": "Pendiente",
      "prioridad": "Media",
      "fecha_limite": "2026-11-30",
      "usuario_id": 2,
      "fecha_creacion": "2026-11-27 10:00:00",
      "fecha_actualizacion": "2026-11-27 10:00:00",
      "usuario_nombre": "Noe Arrevillaga"
    }
  ],
  "paginacion": { "pagina": 1, "limite": 8, "total": 3, "totalPaginas": 1 }
}
```

### GET `/api/tareas/resumen`

```json
{
  "resumen": {
    "total": 5,
    "porEstado": { "Pendiente": 3, "En Proceso": 1, "Completada": 1 },
    "vencidas": 0
  }
}
```

### GET `/api/tareas/:id`

```json
{ "tarea": { "id": 3, "titulo": "Pruebas funcionales del CRUD" } }
```

Devuelve 403 si la tarea pertenece a otro usuario y el solicitante no es administrador.

### POST `/api/tareas`

```bash
curl -X POST http://localhost:3000/api/tareas \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "titulo": "Preparar presentación",
    "descripcion": "Diapositivas y guion",
    "estado": "Pendiente",
    "prioridad": "Alta",
    "fecha_limite": "2026-12-01"
  }'
```

Reglas: título entre 3 y 150 caracteres, descripción máxima de 2000, estado y prioridad dentro del catálogo y fecha válida.

Respuesta 201:

```json
{
  "mensaje": "Tarea creada correctamente.",
  "tarea": { "id": 15, "titulo": "Preparar presentación", "estado": "Pendiente" }
}
```

Un administrador puede incluir `usuario_id` para asignar la tarea a otra cuenta.

### PUT `/api/tareas/:id`

Actualización parcial: se envían solo los campos que cambian.

```bash
curl -X PUT http://localhost:3000/api/tareas/15 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"estado":"Completada"}'
```

```json
{
  "mensaje": "Tarea actualizada correctamente.",
  "tarea": { "id": 15, "estado": "Completada" }
}
```

### DELETE `/api/tareas/:id`

```bash
curl -X DELETE http://localhost:3000/api/tareas/15 \
  -H "Authorization: Bearer $TOKEN"
```

```json
{ "mensaje": "Tarea eliminada correctamente.", "id": 15 }
```

## Usuarios

Solo administradores.

### GET `/api/usuarios`

```json
{
  "datos": [
    {
      "id": 2,
      "nombre": "Noe Arrevillaga",
      "correo": "demo@taskmanager.com",
      "rol": "usuario",
      "fecha_registro": "2026-11-27T10:00:00.000Z",
      "total_tareas": 5
    }
  ],
  "total": 2
}
```

### PATCH `/api/usuarios/:id/rol`

```bash
curl -X PATCH http://localhost:3000/api/usuarios/2/rol \
  -H "Authorization: Bearer $TOKEN_ADMIN" \
  -H "Content-Type: application/json" \
  -d '{"rol":"admin"}'
```

```json
{ "mensaje": "Rol actualizado correctamente.", "id": 2, "rol": "admin" }
```

No es posible cambiar el rol propio (409).

## API externa

### GET `/api/externa/paises`

Público. Devuelve el catálogo de países disponibles.

```json
{
  "datos": [
    { "codigo": "MX", "nombre": "México" },
    { "codigo": "ES", "nombre": "España" }
  ],
  "fuente": "Nager.Date"
}
```

### GET `/api/externa/feriados`

Requiere token. Parámetros: `anio` (2000–2100) y `pais` (ISO de dos letras).

```bash
curl "http://localhost:3000/api/externa/feriados?anio=2026&pais=MX" \
  -H "Authorization: Bearer $TOKEN"
```

```json
{
  "pais": "MX",
  "anio": 2026,
  "total": 9,
  "festivos": [
    {
      "fecha": "2026-01-01",
      "nombre": "Año Nuevo",
      "nombreOriginal": "New Year's Day",
      "tipo": "Público"
    }
  ],
  "fuente": "Nager.Date",
  "cacheado": false
}
```

La segunda consulta del mismo país y año devuelve `cacheado: true` durante una hora.

## Ejemplos con PowerShell

```powershell
$login = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/login `
  -ContentType "application/json" `
  -Body '{"correo":"demo@taskmanager.com","password":"Demo1234!"}'

$headers = @{ Authorization = "Bearer $($login.token)" }

Invoke-RestMethod -Uri "http://localhost:3000/api/tareas?pagina=1&limite=8" -Headers $headers
```
