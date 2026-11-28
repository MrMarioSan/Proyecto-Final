# Base de datos

## Motor y configuración

- Motor: PostgreSQL 16.
- Base de datos: `taskmanager`.
- Scripts: `database/schema.sql` y `database/seed.sql`.
- Conexión: `DATABASE_URL` (Render) o variables `DB_*` (local).

El script `backend/scripts/setupDb.js` ejecuta ambos archivos y es idempotente. Se puede ejecutar con `npm run db:setup` o al arrancar el servicio en Render.

## Modelo relacional

```text
usuarios 1 ──── N tareas
```

Un usuario puede tener muchas tareas. Cada tarea pertenece a un único usuario. Al eliminar una cuenta, sus tareas se eliminan en cascada.

## Tabla `usuarios`

| Columna | Tipo | Restricciones | Descripción |
| --- | --- | --- | --- |
| `id` | SERIAL | PK | Identificador interno |
| `nombre` | VARCHAR(100) | NOT NULL | Nombre completo |
| `correo` | VARCHAR(120) | NOT NULL, UNIQUE | Correo de acceso |
| `password` | VARCHAR(255) | NOT NULL | Hash bcrypt |
| `rol` | VARCHAR(10) | NOT NULL, DEFAULT 'usuario', CHECK | `admin` o `usuario` |
| `fecha_registro` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Alta |

## Tabla `tareas`

| Columna | Tipo | Restricciones | Descripción |
| --- | --- | --- | --- |
| `id` | SERIAL | PK | Identificador interno |
| `titulo` | VARCHAR(150) | NOT NULL | Título de la tarea |
| `descripcion` | TEXT | NULL | Detalle opcional |
| `estado` | VARCHAR(20) | NOT NULL, DEFAULT 'Pendiente', CHECK | `Pendiente`, `En Proceso` o `Completada` |
| `prioridad` | VARCHAR(10) | NOT NULL, DEFAULT 'Media', CHECK | `Baja`, `Media` o `Alta` |
| `fecha_limite` | DATE | NULL | Fecha compromiso |
| `usuario_id` | INTEGER | NOT NULL, FK | Propietario |
| `fecha_creacion` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Alta |
| `fecha_actualizacion` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Última modificación |

Índices: `idx_tareas_usuario (usuario_id)` e `idx_tareas_estado (estado)`.

Llave foránea:

```sql
usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE
```

La columna `fecha_actualizacion` se mantiene con un disparador `BEFORE UPDATE` que asigna `CURRENT_TIMESTAMP`.

## Script de creación

```sql
CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(120) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  rol VARCHAR(10) NOT NULL DEFAULT 'usuario' CHECK (rol IN ('admin', 'usuario')),
  fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tareas (
  id SERIAL PRIMARY KEY,
  titulo VARCHAR(150) NOT NULL,
  descripcion TEXT NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'Pendiente'
    CHECK (estado IN ('Pendiente', 'En Proceso', 'Completada')),
  prioridad VARCHAR(10) NOT NULL DEFAULT 'Media'
    CHECK (prioridad IN ('Baja', 'Media', 'Alta')),
  fecha_limite DATE NULL,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

El resto del script está en `database/schema.sql`.

## Datos de demostración

`database/seed.sql` inserta dos cuentas y seis tareas:

- Administrador: `admin@taskmanager.com` con contraseña `Admin1234!`.
- Usuario: `demo@taskmanager.com` con contraseña `Demo1234!`.
- Cinco tareas del usuario demo en distintos estados y prioridades.
- Una tarea del administrador.

Las contraseñas se guardan como hash bcrypt. Las cuentas usan `ON CONFLICT (correo) DO NOTHING` y las tareas verifican su existencia antes de insertarse, por lo que el script puede ejecutarse varias veces sin duplicar datos ni restablecer contraseñas.

## Consultas representativas

Listar tareas de un usuario con filtros y paginación:

```sql
SELECT t.id, t.titulo, t.descripcion, t.estado, t.prioridad, t.fecha_limite,
       t.usuario_id, t.fecha_creacion, t.fecha_actualizacion,
       u.nombre AS usuario_nombre
  FROM tareas t
  JOIN usuarios u ON u.id = t.usuario_id
 WHERE t.usuario_id = $1
   AND t.estado = $2
 ORDER BY t.fecha_creacion DESC, t.id DESC
 LIMIT 8 OFFSET 0;
```

Resumen por estado:

```sql
SELECT estado, COUNT(*)::int AS total
  FROM tareas
 WHERE usuario_id = $1
 GROUP BY estado;
```

Tareas vencidas:

```sql
SELECT COUNT(*)::int AS total
  FROM tareas
 WHERE usuario_id = $1
   AND fecha_limite IS NOT NULL
   AND fecha_limite < CURRENT_DATE
   AND estado <> 'Completada';
```

Cambio de rol:

```sql
UPDATE usuarios SET rol = $1 WHERE id = $2;
```

Búsqueda sin distinción de mayúsculas:

```sql
SELECT * FROM tareas
 WHERE titulo ILIKE $1 OR descripcion ILIKE $1;
```

Orden por prioridad:

```sql
ORDER BY CASE prioridad
           WHEN 'Alta' THEN 1
           WHEN 'Media' THEN 2
           ELSE 3
         END,
         fecha_creacion DESC;
```

## Integridad y seguridad

- Las consultas usan parámetros; nunca se concatenan valores del usuario.
- El adaptador de `config/db.js` convierte los marcadores `?` en `$1, $2, ...`.
- Los campos de ordenamiento se resuelven con una lista blanca en el controlador.
- El límite de paginación se acota entre 1 y 100.
- La llave foránea impide tareas huérfanas.
- El correo es único a nivel de base de datos y también se valida en la aplicación.
- El borrado en cascada mantiene consistencia cuando se elimina una cuenta.

## Respaldo y restauración

Respaldo:

```bash
pg_dump "$DATABASE_URL" > respaldo.sql
```

Restauración:

```bash
psql "$DATABASE_URL" < respaldo.sql
```

## Recreación completa

```bash
cd backend
npm run db:setup
```

Para empezar desde cero en local:

```bash
dropdb taskmanager
createdb taskmanager
npm run db:setup
```

En Render, el plan gratuito de PostgreSQL se recrea al eliminar la base desde el panel.
