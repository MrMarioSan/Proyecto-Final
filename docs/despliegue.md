# Despliegue

## Arquitectura publicada

El despliegue recomendado usa solo Render:

```text
Navegador
   │
   ▼
Render Static Site (React)  ──►  Render Web Service (Express)  ──►  Render PostgreSQL
                                        │
                                        └──► Nager.Date
```

El archivo `render.yaml` define los tres recursos: `taskmanager-db`, `taskmanager-api` y `taskmanager-web`.

## Opción A: Render con Blueprint

### 1. Creación del Blueprint

1. Se entra a `https://dashboard.render.com`.
2. Se pulsa **New → Blueprint**.
3. Se conecta la cuenta de GitHub y se selecciona `MrMarioSan/Proyecto-Final`.
4. Render lee `render.yaml` y muestra los recursos.
5. Se aplica el Blueprint.

Render crea:

| Recurso | Nombre | Tipo |
| --- | --- | --- |
| Base de datos | `taskmanager-db` | PostgreSQL gratuito |
| API | `taskmanager-api` | Web Service Node |
| Frontend | `taskmanager-web` | Static Site |

### 2. Variables administradas por el Blueprint

| Variable | Servicio | Origen |
| --- | --- | --- |
| `DATABASE_URL` | API | Conexión interna de `taskmanager-db` |
| `JWT_SECRET` | API | Generado por Render |
| `JWT_EXPIRES_IN` | API | `2h` |
| `CORS_ORIGIN` | API | `https://taskmanager-web-jhtw.onrender.com` |
| `VITE_API_URL` | Frontend | `https://taskmanager-api-6s1h.onrender.com/api` |

Render asignó los sufijos `-jhtw` y `-6s1h` porque los nombres base ya estaban ocupados. Las URL reales ya están configuradas en `render.yaml`; si vuelven a cambiar, `CORS_ORIGIN` y `VITE_API_URL` se actualizan y el Blueprint se sincroniza.

### 3. Inicialización de la base

El servicio de la API ejecuta al arrancar:

```bash
node scripts/setupDb.js && node server.js
```

Ese comando crea las tablas, carga las cuentas y las tareas demo, y luego inicia Express. Los scripts son idempotentes: no duplican datos ni restablecen contraseñas.

### 4. Verificación

- `https://taskmanager-api-6s1h.onrender.com/api/health` debe devolver `estado: "ok"` y `baseDatos: "conectada"`.
- Se abre `https://taskmanager-web-jhtw.onrender.com`.
- Se inicia sesión con las cuentas demo.
- Se prueban CRUD, filtros, paginación, usuarios y feriados.

Los servicios gratuitos se suspenden tras un periodo de inactividad; la primera carga puede tardar cerca de un minuto.

### 5. Actualizaciones

Cada `git push` a `main` vuelve a desplegar la API y el sitio estático. El backend ejecuta de nuevo el script de inicialización, que no altera los datos existentes.

## Opción B: Docker Compose

El repositorio incluye `docker-compose.yml` con PostgreSQL 16, la API y Nginx.

```bash
docker compose up --build
```

| Servicio | URL local | Descripción |
| --- | --- | --- |
| Frontend | `http://localhost:8080` | Nginx sirve la SPA y hace proxy de `/api` |
| Backend | `http://localhost:3000/api` | API Express |
| PostgreSQL | `localhost:5433` | Base `taskmanager` |

La primera vez, PostgreSQL ejecuta `database/schema.sql` y `database/seed.sql` desde `/docker-entrypoint-initdb.d`.

Variables recomendadas:

```bash
DB_PASSWORD=una_contrasena_segura
JWT_SECRET=un_secreto_de_al_menos_32_caracteres
docker compose up --build -d
```

En PowerShell:

```powershell
$env:DB_PASSWORD="una_contrasena_segura"
$env:JWT_SECRET="un_secreto_de_al_menos_32_caracteres"
docker compose up --build -d
```

Para reiniciar desde cero:

```bash
docker compose down -v
docker compose up --build
```

## Opción C: frontend en Vercel o Netlify

Si se prefiere separar el frontend:

- Directorio raíz: `frontend`.
- Comando: `npm run build`.
- Salida: `dist`.
- Variable `VITE_API_URL`: URL pública de la API con `/api`.
- Reescritura de SPA: `vercel.json` o `public/_redirects`.

La variable `CORS_ORIGIN` se actualiza en Render con el dominio del frontend.

## Compilación local de producción

```bash
cd backend
npm ci --omit=dev
NODE_ENV=production node server.js
```

```bash
cd frontend
npm ci
npm run build
npm run preview
```

## Lista de verificación posterior al despliegue

- `/api/health` responde 200 y la base está conectada.
- El login de las cuentas demo funciona.
- El frontend carga sin errores en la consola.
- La recarga de `/feriados` y `/usuarios` no devuelve 404.
- La creación, edición, finalización y eliminación de una tarea actualizan la lista.
- Un usuario normal no accede a `/usuarios`.
- El cierre de sesión invalida el token.
- Los feriados cargan y la segunda consulta usa caché.
- `JWT_SECRET`, `DATABASE_URL` y `CORS_ORIGIN` son de producción.
- El repositorio no incluye `.env`.

## Solución de problemas

| Síntoma | Causa probable | Acción |
| --- | --- | --- |
| `/api/health` devuelve 503 | La API no conecta con PostgreSQL | Revisión de `DATABASE_URL` y del estado de `taskmanager-db` |
| Error de CORS | `CORS_ORIGIN` no coincide con el dominio | Ajuste de la variable y redeploy |
| 404 al recargar una ruta | Falta la reescritura de SPA | Revisión de las rutas del Static Site |
| El frontend llama a `localhost` | `VITE_API_URL` no se definió al compilar | Corrección de la variable y redeploy |
| Token inválido tras reiniciar | Cambió `JWT_SECRET` | Mantenimiento del mismo secreto o aceptación del cierre de sesiones |
| La API tarda en responder | Servicio gratuito suspendido | Espera de la primera carga |
| Error al crear tablas | La base aún no estaba lista | Redeploy de la API; el script es idempotente |

## Seguridad en producción

- Render sirve HTTPS en todos los servicios.
- `JWT_SECRET` lo genera Render y no se versiona.
- `DATABASE_URL` se inyecta desde la base y no se escribe en el código.
- La conexión interna de Render no requiere TLS; para conexiones externas se usa `DB_SSL=true`.
- El almacén de tokens revocados y la caché de feriados viven en memoria; con varias instancias se moverían a Redis.
- Se recomienda configurar respaldos y revisar los límites del plan gratuito de PostgreSQL.
- Se recomienda mantener las dependencias actualizadas con `npm audit`.
