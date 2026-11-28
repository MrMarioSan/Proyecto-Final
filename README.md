# Sistema de Gestión de Tareas

Aplicación full stack para organizar pendientes personales y de equipo. Incluye autenticación con JWT, roles de administrador y usuario, CRUD completo de tareas, filtros, paginación, panel de administración y consulta de días festivos desde una API externa.

**Aplicación:** https://taskmanager-web-jhtw.onrender.com  
**API:** https://taskmanager-api-6s1h.onrender.com/api  
**Repositorio:** https://github.com/MrMarioSan/Proyecto-Final

**Estado:** desplegada en Render y verificada. Backend con 49 pruebas automatizadas (Jest + Supertest) y cobertura del 87.59 % en sentencias.

Esta guía documenta la arquitectura, la instalación, las pruebas y el despliegue del proyecto para cualquier persona que necesite ejecutarlo o publicarlo.

## Tecnologías

| Capa | Tecnologías |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7, CSS propio |
| Backend | Node.js, Express 5, JSON Web Tokens, bcryptjs |
| Base de datos | PostgreSQL 16 o superior (Render usa 18) |
| Pruebas | Jest 30, Supertest |
| API externa | Nager.Date (días festivos públicos) |

## Características

- Registro e inicio de sesión con contraseñas cifradas con bcrypt.
- Sesiones JWT con identificador único y revocación al cerrar sesión.
- Roles `admin` y `usuario` con permisos diferenciados.
- CRUD de tareas con título, descripción, estado, prioridad y fecha límite.
- Filtros por estado y prioridad, búsqueda por texto y cuatro criterios de orden.
- Paginación con parámetros sincronizados en la URL.
- Resumen de tareas por estado y aviso de tareas vencidas.
- Panel de administración para consultar cuentas y cambiar roles.
- Días festivos por país y año, con caché de una hora y manejo de errores de red.
- Interfaz adaptable, navegación por teclado, foco visible y contraste AA.
- Validación en cliente y servidor con mensajes en español.

## Capturas

| Inicio de sesión | Panel de tareas |
| --- | --- |
| ![Inicio de sesión](docs/capturas/inicio-sesion.jpeg) | ![Panel de tareas](docs/capturas/panel-tareas.jpeg) |

| Días festivos | Administración de usuarios |
| --- | --- |
| ![Días festivos](docs/capturas/dias-festivos.jpeg) | ![Usuarios](docs/capturas/usuarios.jpeg) |

Captura de la aplicación publicada: [panel en Render](docs/capturas/produccion-panel.jpeg).

## Estructura del proyecto

```text
Sistema de Gestión de Tareas/
├── backend/
│   ├── config/          Configuración de entorno y conexión a PostgreSQL
│   ├── controllers/     Lógica de autenticación, tareas, usuarios y API externa
│   ├── middlewares/     Autenticación, roles, límite de intentos y errores
│   ├── routes/          Definición de rutas de la API
│   ├── scripts/         Configuración inicial de la base de datos
│   ├── services/        Integración con Nager.Date y caché
│   ├── tests/           Pruebas automatizadas con Jest y Supertest
│   └── utils/           Errores, validaciones y almacén de tokens revocados
├── database/
│   ├── schema.sql       Creación de tablas, índices y llaves foráneas
│   └── seed.sql         Datos de demostración
├── docs/                Arquitectura, base de datos, API, pruebas, despliegue e IA
├── frontend/
│   └── src/             Componentes, páginas, contexto de sesión y estilos
├── docker-compose.yml   Despliegue local con Docker
└── README.md
```

## Requisitos

- Node.js 20 o superior (verificado con Node 24).
- npm 10 o superior.
- PostgreSQL 16 local o una instancia gestionada (Render la incluye).
- Puertos 3000 y 5173 disponibles para backend y frontend.

## Instalación local

Los pasos siguientes permiten ejecutar el proyecto en un entorno nuevo.

### 1. Base de datos

Con PostgreSQL local, la base se crea y los scripts se ejecutan desde la carpeta `backend`:

```bash
createdb taskmanager
npm install
npm run db:setup
```

También es posible usar una instancia gestionada: basta con definir `DATABASE_URL`. El script ejecuta `database/schema.sql` y `database/seed.sql`; ambos son idempotentes.

Para ejecutar los scripts manualmente con `psql`:

```bash
psql -d taskmanager -f database/schema.sql
psql -d taskmanager -f database/seed.sql
```

### 2. Variables de entorno

El archivo `backend/.env.example` se copia a `backend/.env` y se ajustan los valores:

```env
PORT=3000
NODE_ENV=development
DATABASE_URL=
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=
DB_NAME=taskmanager
DB_SSL=false
DB_SSL_STRICT=false
JWT_SECRET=un_secreto_largo_aleatorio_de_al_menos_32_caracteres
JWT_EXPIRES_IN=2h
CORS_ORIGIN=http://localhost:5173
```

Si se define `DATABASE_URL`, el backend la usa y omite las variables `DB_*`. `JWT_SECRET` es obligatorio y debe tener al menos 32 caracteres. El archivo `.env` está excluido del repositorio.

### 3. Backend

El backend se inicia con:

```bash
cd backend
npm install
npm run dev
```

La API queda disponible en `http://localhost:3000` y se verifica con `GET http://localhost:3000/api/health`.

### 4. Frontend

El frontend se inicia con:

```bash
cd frontend
npm install
npm run dev
```

La aplicación se abre en `http://localhost:5173`. Si la API está en otra dirección, `frontend/.env.example` se copia a `frontend/.env` y se cambia `VITE_API_URL`.

## Cuentas de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Usuario | `demo@taskmanager.com` | `Demo1234!` |
| Administrador | `admin@taskmanager.com` | `Admin1234!` |

Los datos de ejemplo incluyen cinco tareas del usuario demo y una del administrador.

## Scripts

### Backend

| Comando | Descripción |
| --- | --- |
| `npm start` | Inicia el servidor en modo producción |
| `npm run dev` | Inicia el servidor con recarga automática |
| `npm run db:setup` | Crea las tablas y carga los datos demo |
| `npm test` | Ejecuta las 49 pruebas automatizadas |
| `npm run test:coverage` | Ejecuta las pruebas y genera el reporte de cobertura |

### Frontend

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Genera la versión de producción en `dist/` |
| `npm run preview` | Sirve localmente la versión compilada |

## Endpoints principales

| Método | Ruta | Acceso |
| --- | --- | --- |
| POST | `/api/auth/register` | Público |
| POST | `/api/auth/login` | Público |
| POST | `/api/auth/logout` | Autenticado |
| GET | `/api/auth/perfil` | Autenticado |
| GET | `/api/tareas` | Autenticado |
| GET | `/api/tareas/resumen` | Autenticado |
| GET | `/api/tareas/:id` | Autenticado |
| POST | `/api/tareas` | Autenticado |
| PUT | `/api/tareas/:id` | Autenticado |
| DELETE | `/api/tareas/:id` | Autenticado |
| GET | `/api/usuarios` | Administrador |
| PATCH | `/api/usuarios/:id/rol` | Administrador |
| GET | `/api/externa/paises` | Público |
| GET | `/api/externa/feriados` | Autenticado |
| GET | `/api/health` | Público |

La referencia completa, con cuerpos de petición, respuestas y códigos de error, está en [docs/api.md](docs/api.md).

## Pruebas

Las pruebas se ejecutan desde `backend`:

```bash
cd backend
npm test
```

Resultado actual:

```text
Test Suites: 5 passed, 5 total
Tests:       49 passed, 49 total
```

Cobertura: 87.59 % de sentencias, 76.7 % de ramas, 98 % de funciones y 88.11 % de líneas. El detalle de los casos y de la verificación manual está en [docs/pruebas.md](docs/pruebas.md).

## Despliegue

El proyecto incluye Docker Compose para levantar PostgreSQL, backend y frontend con un solo comando:

```bash
docker compose up --build
```

La aplicación queda en `http://localhost:8080` y la API en `http://localhost:3000/api`.

El despliegue en Render se describe en `render.yaml`: crea PostgreSQL, la API y un sitio estático para el frontend. La guía completa está en [docs/despliegue.md](docs/despliegue.md).

- Aplicación: https://taskmanager-web-jhtw.onrender.com
- API: https://taskmanager-api-6s1h.onrender.com/api

## Documentación

- [Arquitectura](docs/arquitectura.md)
- [Base de datos](docs/base-de-datos.md)
- [API REST](docs/api.md)
- [Pruebas](docs/pruebas.md)
- [Despliegue](docs/despliegue.md)

## Seguridad

- Contraseñas cifradas con bcrypt (factor 10).
- JWT firmado con secreto de al menos 32 caracteres y expiración de dos horas.
- Revocación de sesiones al cerrar sesión mediante `jti`.
- Consultas parametrizadas para prevenir inyección SQL.
- Validación y límites de longitud en todas las entradas.
- Límite de intentos en login y registro.
- CORS restringido por variable de entorno.
- Cabeceras `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy`.
- Archivo `.env` fuera del control de versiones.

## Autor

Noe Arrevillaga Ramírez. Universidad Tecmilenio, Desarrollo Full Stack.
