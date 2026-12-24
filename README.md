# CR TECH SOLUTIONS

Sitio web estático de una sola página para presentar servicios, trabajos, promociones y recibir solicitudes de contacto o cotización. La interfaz y el panel administrativo están en `index.html`; el contenido puede guardarse en el navegador o sincronizarse con Supabase.

## Publicar en GitHub Pages

1. Sube `index.html` y `sw.js` a la raíz de la rama `main`.
2. En **Settings → Pages**, selecciona **Deploy from a branch**, rama `main` y carpeta `/ (root)`.
3. Abre el sitio publicado. En la primera visita con conexión, el navegador instala el service worker y guarda la página para abrirla sin conexión.

El service worker usa una caché versionada. Al publicar cambios, el navegador instala la versión nueva y elimina las cachés anteriores al activar el worker.

## Usar el panel

- Abre `#/admin` en la URL del sitio.
- Sin Supabase, el primer acceso solicita crear una contraseña local. Servicios, galería, promociones, datos del negocio, clientes y solicitudes quedan guardados solo en ese navegador.
- Para compartir cambios y recibir solicitudes desde otros dispositivos, conecta Supabase siguiendo los pasos de abajo.
- El panel permite editar el catálogo y los datos de contacto, cargar imágenes, publicar promociones y descargar/restaurar un respaldo JSON.

## Configurar Supabase (opcional)

1. Crea un proyecto en Supabase y ejecuta `schema.sql` en **SQL Editor → New query**.
2. En **Authentication → Users**, crea usuarios solo para administradores de confianza. Todo usuario autenticado tiene permisos de administrador sobre el contenido y los datos de clientes/solicitudes.
3. En **Project Settings → API**, copia el **Project URL** y la clave **anon/public**.
4. En `index.html`, asigna esos valores a `SB.url` y `SB.key`. La clave anon es pública por diseño: el acceso se limita con RLS, configurado en `schema.sql`. Nunca incluyas la clave `service_role` en el sitio.
5. Publica de nuevo y entra a `#/admin` con el correo y la contraseña del usuario de Supabase.

El esquema crea las tablas que consume el sitio:

- `crt_site`: contenido del sitio, de lectura pública y escritura solo para usuarios autenticados.
- `crt_req`: solicitudes. Los visitantes pueden insertar solicitudes; solo usuarios autenticados pueden consultarlas, editarlas o borrarlas.
- `crt_admin`: lista de clientes, disponible solo para usuarios autenticados.

`schema.sql` no borra tablas antiguas. El gestor E.A. SRL y su tabla `ea_data` ya no forman parte de este sitio.

## Modo sin conexión

Después de una visita exitosa con conexión, el service worker sirve la página guardada cuando no hay internet. Las solicitudes hechas con Supabase configurado y sin conexión quedan en una cola local y se intentan enviar al volver la conexión o al recargar el sitio. Sin Supabase, los datos permanecen únicamente en el almacenamiento local del navegador y no se sincronizan entre equipos.

## Datos del negocio y privacidad

Las solicitudes guardadas en Supabase pueden incluir nombre, teléfono, correo opcional, servicio y mensaje. La configuración del sitio contiene los datos de contacto, contenido e imágenes que el administrador publica. Mantén limitados los usuarios autenticados y protege las copias de respaldo, que pueden incluir información personal de clientes.
