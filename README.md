# E.A SRL · Sistema de gestión

Cotizaciones, facturas, inventario y reloj de asistencia para puertas, ventanas y vidrios. Un solo archivo (`index.html`), modo oscuro por defecto, funciona sin internet y se sincroniza con Supabase cuando hay conexión.

Archivos de la app: `index.html`, `sw.js`, `schema.sql`, `README.md` y la función en `supabase/functions/ea-api/`.

## 1. Publicar en GitHub Pages
1. Publica los archivos del repositorio, incluida la carpeta `supabase/`, en la rama `main`.
2. **Settings → Pages → Deploy from a branch → main → / (root)**.
3. Abre `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/` con internet una primera vez. Después abre también sin internet.
4. En el celular: Android, menú ⋮ → Instalar app; iPhone, Compartir → Agregar a pantalla de inicio. Se guarda con tu logo (súbelo en Configuración o en el login).

## 2. Sincronización segura automática
La app usa el proyecto Supabase vinculado al repositorio y las cuentas existentes de **Empleados con acceso**. Cada persona inicia sesión una vez por equipo; luego los cambios se sincronizan automáticamente. No se pide ni se guarda una contraseña de Supabase en los dispositivos.

La función requiere una configuración inicial única en el proyecto `ceshaliwqqzxjnvzifho`. Desde una computadora con Supabase CLI y acceso de administrador:
1. Ejecuta `supabase login`.
2. Crea y guarda el secreto de firma: `supabase secrets set EA_SESSION_SECRET="$(openssl rand -hex 32)" --project-ref ceshaliwqqzxjnvzifho`.
3. Despliega la función: `supabase functions deploy ea-api --project-ref ceshaliwqqzxjnvzifho`. Supabase entrega a la función la clave `service_role` en el servidor; no la copies.
4. Publica esta versión de la app en GitHub Pages.
5. Después de que Pages publique la nueva versión, ejecuta `schema.sql` en **SQL Editor**. Esto impide el acceso directo del navegador a la tabla; la función seguirá sincronizando.
6. En cada dispositivo, inicia sesión con el usuario y contraseña de la app. La sesión queda guardada por 30 días; los cambios se actualizan automáticamente en los otros equipos.

Este procedimiento conserva los datos y usuarios que ya existen en `ea_data`. No borres ni recrees el proyecto o la tabla. Para un proyecto nuevo, primero hay que migrar un usuario y los datos existentes. Nunca pongas la clave `service_role` ni el secreto `EA_SESSION_SECRET` en GitHub, en `index.html` o en un mensaje.

## 3. Reloj de entrada y salida
1. **Configuración → Empleados**: asigna a cada empleado un PIN de 4 a 6 números, sin repetir.
2. En la tablet de la entrada toca **Marcar entrada o salida** (o abre `.../index.html#marcar`). El empleado escribe su PIN y el sistema marca entrada o salida solo.
3. Los administradores ven todo en **Asistencia** (quién está trabajando, horas y descarga en CSV) y reciben avisos al marcar (toca **Activar avisos**).
4. Escribe el WhatsApp del administrador en Configuración para que, al marcar, aparezca el botón **Avisar por WhatsApp**.

## 4. Inventario
- **Inventario → Agregar artículo**: nombre, código, categoría, unidad, existencia inicial, mínimo, costo, precio, suplidor y ubicación.
- **Entrada / Salida / Ajustar** en cada artículo; cada movimiento queda registrado con fecha, usuario y nota. La existencia se calcula desde los movimientos, así que dos equipos no se pisan.
- **PDF**: inventario completo, lista para comprar (con suplidor y sugerido) y movimientos.
- **Facturas**: si una línea tiene exactamente el nombre de un artículo, al guardar la factura se descuenta (también al convertir una cotización) y se devuelve si borras la factura. Al elegir un artículo con precio, el precio se llena solo.
- **Avisos de poco stock**: al llegar al mínimo o agotarse sale una ventana con **Avisar por WhatsApp**, un número en el menú y en el inicio, y los administradores reciben una notificación (con la base conectada y la app abierta).
- Sin configurar nada más, el botón **Avisar por WhatsApp** abre WhatsApp con el mensaje listo y alguien debe tocar enviar. Para que salga solo, mira la sección 4.1.
- Costos y valor del inventario: solo administradores.

## 4.1 Avisos de WhatsApp automáticos
Configuración → **Avisos automáticos por WhatsApp**. Usa CallMeBot, un servicio gratuito, no oficial y de uso personal:
1. Cada administrador guarda en sus contactos el número +34 623 78 64 49 (CallMeBot) y le escribe por WhatsApp: `I allow callmebot to send me messages`.
2. CallMeBot le responde con su APIKEY (puede tardar hasta 2 minutos; si no llega, reintenta en 24 horas).
3. En el sistema, escribe una línea por administrador: `+18095551234,APIKEY`, y pulsa **Enviar mensaje de prueba**.
- Salen solos: el aviso de inventario bajo o agotado (varios artículos de una misma factura van en un solo mensaje) y el aviso de cada entrada o salida de empleados. Cada uno se puede apagar.
- Sin internet, los avisos esperan en el equipo y salen al volver la conexión.
- Límites: el servicio no confirma la entrega, así que usa la prueba; los destinatarios son los mismos números que se activaron en CallMeBot (cada uno recibe en su propio WhatsApp); la APIKEY queda guardada en la configuración que ven los equipos de la empresa; y al ser gratuito y no oficial puede fallar o cambiar sin aviso.
- Alternativa oficial: la API de WhatsApp Business de Meta. Requiere una cuenta de empresa verificada, plantillas de mensaje aprobadas y se cobra por mensaje entregado; necesita un pequeño servidor (por ejemplo una función de Supabase). No está incluida.

## 4.2 Fotos de empleados y de artículos
- **Empleados:** en **Configuración → Empleados** toca el círculo de cada uno, o tu propia foto abajo del menú. Puedes elegir de la galería o tomar la foto con la cámara, arrastrar para encuadrar, acercar con la barra, girar y quitar. La foto sale en el menú, en Asistencia, en el reloj de marcar y en la bienvenida.
- **Artículos:** en el formulario del artículo toca **Foto del artículo** (o toca el cuadro con “+” en la lista). Toca la miniatura para verla en grande.
- Las fotos se recortan solas a un tamaño medio (320 px para empleados, 480 px para artículos, unos 10 a 50 KB cada una) y se sincronizan con la base de datos sin hacer lenta la app.

## 4.3 Cuentas por cobrar y reportes (solo administradores)
- **Por cobrar:** clientes con facturas pendientes, cuánto deben y desde hace cuántos días, con un botón **Cobrar por WhatsApp** que abre el mensaje listo con el detalle.
- **Reportes:** ventas de los últimos 6 meses, mejores clientes, ITBIS facturado por mes y descarga de las ventas en CSV (fecha, número, NCF, cliente, RNC, subtotal, ITBIS, total). No es el formato oficial de la DGII: úsalo como apoyo para tu contador.
- **Clientes:** ahora se pueden editar; al cambiar un nombre se actualizan sus facturas.

## 4.4 Diseño
- Estilo inspirado en Apple: tipografía del sistema (San Francisco en iPhone y Mac), paleta blanco, gris titanio, negro y azul #0071E3, vidrio esmerilado en el menú y las ventanas, esquinas redondeadas y sombras suaves. Los iconos son de trazo fino al estilo Lucide.
- Modo oscuro (por defecto) y modo claro con el botón **Tema**. En **Configuración → Color de acento** puedes cambiar el azul por el naranja de tu marca.
- Menú lateral con secciones que se pueden plegar; en tableta pasa a solo iconos y en celular es una barra inferior. Las ventanas son hojas que suben desde abajo en el celular.
- Inicio con indicadores (ventas totales, cobrado hoy, facturas emitidas, por cobrar, clientes, productos, cotizaciones), gráfico de ventas por mes y estado de cobro, con datos reales del sistema.
- Solo se muestran los datos que el sistema ya tiene: no hay gastos, balance general, métodos de pago ni correo de clientes porque esos datos no existen.

## 5. RNC: que salga el nombre del cliente
1. Al escribir un RNC sin padrón cargado, el formulario ofrece **Descargar y cargar**. Si la DGII no permite la descarga automática desde el navegador, ve a **Configuración → Padrón de RNC**, descarga el archivo de la DGII y cárgalo (no hace falta descomprimir el zip).
2. Se hace una vez por equipo (tarda cerca de un minuto) y luego funciona sin internet. Vuelve a cargarlo de vez en cuando para tener los contribuyentes nuevos.

## 6. NCF y comprobantes fiscales
- En cada factura eliges el tipo (B01, B02, B14, B15 y e-CF E31, E32, E44, E45), el NCF y su fecha de vencimiento.
- En **Configuración → Comprobantes fiscales (NCF)** puedes escribir la secuencia que te autorizó la DGII: el NCF se asigna solo y avisa cuando quedan pocos o vence.
- No deja guardar una factura con NCF si falta el RNC o la dirección de tu empresa, la fecha de vencimiento, si el NCF está vencido, repetido o con formato incorrecto, o si un crédito fiscal no lleva el RNC del cliente.
- La factura impresa lleva: razón social y RNC, dirección, tipo de comprobante en palabras, NCF, fecha de emisión y de vencimiento, datos del cliente, detalle, subtotal, ITBIS y total. Sin NCF dice “Documento sin comprobante fiscal”.
- **Importante:** este sistema no emite ni firma comprobantes electrónicos (e-CF) ni los envía a la DGII. Registra e imprime el NCF o e-NCF que te dé la DGII o tu proveedor de facturación electrónica. El QR del sistema es interno. Todo el ITBIS usa un solo porcentaje (no hay líneas exentas). Valida con tu contador.

## 7. Imprimir
En Configuración elige el **Tamaño de papel** (Carta o A4). Al imprimir deja los márgenes en “Ninguno” y desactiva los encabezados y pies de página del navegador.

## Sin internet
Todo funciona sin conexión (cotizar, facturar, inventario, marcar, imprimir) y se guarda en el equipo; al volver el internet se sincroniza solo. “Compartir imagen” y los envíos por WhatsApp necesitan internet.

## Importante
- Primer acceso: usuario `admin`, contraseña `admin123`. Cámbiala de inmediato en Configuración.
- La Edge Function autentica a cada usuario de la app y mantiene la clave privilegiada de Supabase solo en el servidor. Las contraseñas existentes se migran de texto a SHA-256 cuando se usan; los PIN del reloj y las APIKEY de WhatsApp se guardan tal cual. La configuración y la gestión de usuarios solo las pueden modificar administradores autenticados.
- Para actualizar el sistema, sube los archivos nuevos a GitHub y abre la página; el service worker cambia su versión de caché al actualizarse.
- Si dos personas editan lo mismo a la vez, gana el último en guardar.
- Respaldo manual: **Configuración → Descargar respaldo**.
