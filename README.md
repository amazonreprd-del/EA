# E.A SRL · Sistema de gestión

Aplicación web de cotizaciones, facturas, clientes, productos y asistencia.

## Sincronizar los datos entre dispositivos

La aplicación usa Supabase para sincronizar. La URL del proyecto y la clave pública ya están configuradas en `index.html`; los datos solo se comparten después de conectar cada dispositivo a la misma base de datos.

1. En Supabase, abre **SQL Editor**, pega `schema.sql` y ejecútalo. Si ya existe la tabla `ea_data`, el script actualiza la política de acceso.
2. En **Authentication → Users**, crea un usuario confirmado para esta aplicación. En la configuración de autenticación, desactiva el registro público de usuarios para que cuentas ajenas no puedan obtener acceso.
3. En cada dispositivo, abre la aplicación e inicia sesión. En el primer dispositivo, el acceso inicial es `admin` / `admin123`; cambia esa contraseña en **Configuración**.
4. Ve a **Configuración → Base de datos (nube)**. La URL y la clave pública ya aparecen; completa el correo y la contraseña del usuario de Supabase y pulsa **Conectar**.
5. Repite el paso 4 en cada dispositivo usando la misma cuenta de Supabase. Una vez conectado, los cambios se sincronizan automáticamente mientras haya internet.

Al conectar por primera vez, los datos locales de ese dispositivo se combinan con los de la nube. Haz un respaldo desde **Configuración → Respaldo de datos** antes de conectar si ya tienes información importante en varios equipos.

## Seguridad

- Los datos no son públicos: `schema.sql` activa RLS y permite acceso solo a usuarios autenticados. Desactiva el registro público en Supabase y crea únicamente las cuentas autorizadas.
- La clave `publishable`/`anon` está diseñada para estar en el navegador; nunca pongas una clave `service_role` en este repositorio.
- El correo y la contraseña del usuario de Supabase se guardan en el almacenamiento local de cada navegador para mantener la conexión. Conecta solo dispositivos de confianza y cierra sesión en equipos compartidos.
- Cambia la contraseña inicial `admin123` antes de usar datos reales.
- Los datos se guardan localmente si se pierde la conexión y se sincronizan al reconectar. Evita editar el mismo registro simultáneamente en dos equipos.
