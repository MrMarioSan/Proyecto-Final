INSERT INTO usuarios (nombre, correo, password, rol) VALUES
  ('Administrador', 'admin@taskmanager.com',
   '$2b$10$nFIlIyl1sLHPza3ToTBiT.CcS8OSpSsGz9sP9nPoGQP/HL.j56KQq', 'admin'),
  ('Noe Arrevillaga', 'demo@taskmanager.com',
   '$2b$10$wbzBWmq80mDxqTThnwmrfOD8t77hujxUEWHpi0ySBg5iZZrplEoNW', 'usuario')
ON CONFLICT (correo) DO NOTHING;

INSERT INTO tareas (titulo, descripcion, estado, prioridad, fecha_limite, usuario_id)
SELECT 'Terminar documentación del reto', 'Redactar arquitectura, endpoints y pruebas.', 'En Proceso', 'Alta', CURRENT_DATE + INTERVAL '5 days', u.id
FROM usuarios u
WHERE u.correo = 'demo@taskmanager.com'
  AND NOT EXISTS (
    SELECT 1 FROM tareas t
    WHERE t.titulo = 'Terminar documentación del reto' AND t.usuario_id = u.id
  );

INSERT INTO tareas (titulo, descripcion, estado, prioridad, fecha_limite, usuario_id)
SELECT 'Configurar despliegue en la nube', 'Publicar backend, frontend y base de datos.', 'Pendiente', 'Alta', CURRENT_DATE + INTERVAL '10 days', u.id
FROM usuarios u
WHERE u.correo = 'demo@taskmanager.com'
  AND NOT EXISTS (
    SELECT 1 FROM tareas t
    WHERE t.titulo = 'Configurar despliegue en la nube' AND t.usuario_id = u.id
  );

INSERT INTO tareas (titulo, descripcion, estado, prioridad, fecha_limite, usuario_id)
SELECT 'Pruebas funcionales del CRUD', 'Validar crear, listar, editar y eliminar tareas.', 'Pendiente', 'Media', CURRENT_DATE + INTERVAL '3 days', u.id
FROM usuarios u
WHERE u.correo = 'demo@taskmanager.com'
  AND NOT EXISTS (
    SELECT 1 FROM tareas t
    WHERE t.titulo = 'Pruebas funcionales del CRUD' AND t.usuario_id = u.id
  );

INSERT INTO tareas (titulo, descripcion, estado, prioridad, fecha_limite, usuario_id)
SELECT 'Revisar accesibilidad de la interfaz', 'Checklist de etiquetas, foco y contraste.', 'Completada', 'Baja', CURRENT_DATE - INTERVAL '2 days', u.id
FROM usuarios u
WHERE u.correo = 'demo@taskmanager.com'
  AND NOT EXISTS (
    SELECT 1 FROM tareas t
    WHERE t.titulo = 'Revisar accesibilidad de la interfaz' AND t.usuario_id = u.id
  );

INSERT INTO tareas (titulo, descripcion, estado, prioridad, fecha_limite, usuario_id)
SELECT 'Documentar uso de herramientas de IA', 'Registrar consulta, propuesta y ajustes.', 'Pendiente', 'Media', CURRENT_DATE + INTERVAL '7 days', u.id
FROM usuarios u
WHERE u.correo = 'demo@taskmanager.com'
  AND NOT EXISTS (
    SELECT 1 FROM tareas t
    WHERE t.titulo = 'Documentar uso de herramientas de IA' AND t.usuario_id = u.id
  );

INSERT INTO tareas (titulo, descripcion, estado, prioridad, fecha_limite, usuario_id)
SELECT 'Revisar tareas del equipo', 'Panel de administración: supervisar todas las tareas.', 'En Proceso', 'Alta', CURRENT_DATE + INTERVAL '2 days', u.id
FROM usuarios u
WHERE u.correo = 'admin@taskmanager.com'
  AND NOT EXISTS (
    SELECT 1 FROM tareas t
    WHERE t.titulo = 'Revisar tareas del equipo' AND t.usuario_id = u.id
  );
