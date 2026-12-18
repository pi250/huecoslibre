# Gappy · Huecos libres de última hora

Web app (HTML + JS sin build) conectada a **Supabase** (Auth + Postgres + Realtime).

```
index.html            Shell de la app + Content-Security-Policy
css/styles.css        Estilos
js/config.js          URL y clave PÚBLICA (anon) de Supabase  ← rellenar
js/app.js             Aplicación
vendor/supabase.js    supabase-js 2.120.0 servido desde tu dominio (sin CDN de terceros)
supabase/schema.sql   Tablas, RLS, funciones RPC, índices, Realtime
supabase/tests/       Pentest de la base de datos y prueba de concurrencia
_headers, _redirects  Cabeceras de seguridad (Netlify / Cloudflare Pages)
vercel.json           Cabeceras de seguridad (Vercel)
```

## Puesta en marcha

1. **Crea un proyecto** en <https://supabase.com>.
2. **SQL Editor** → pega y ejecuta `supabase/schema.sql` completo.
3. **Authentication → Providers → Email**: activa *Confirm email*.
   **Authentication → URL Configuration**: pon la URL donde publicas la web como *Site URL* y en *Redirect URLs*.
   **Authentication → Policies / Passwords**: longitud mínima 8 y, si tu plan lo permite, *Leaked password protection*.
   Recomendado: activa CAPTCHA (Turnstile / hCaptcha) en *Attack Protection* para frenar bots de registro.
4. **Cuentas de negocio**: los registros desde la web son siempre *clientes*. Para dar de alta un salón,
   crea el usuario en *Authentication → Users → Add user* (contraseña fuerte) y ejecuta en el SQL Editor:
   ```sql
   select public.admin_make_business('salon@email.com', 'Nombre del salón', 'C/ Dirección, 1 · Barrio', 'Salamanca');
   ```
   (El administrador también puede hacerlo desde su panel: pestaña *Clientes → Convertir en comercio*.)
5. **Cuenta de administrador**: crea tu usuario en *Authentication → Users → Add user* (marca *Auto Confirm User*)
   y ejecuta en el SQL Editor:
   ```sql
   select public.admin_grant_admin('tu-email@ejemplo.com');
   ```
   Al entrar en la web con esa cuenta verás el **Panel de administración**: estadísticas, clientes
   (nombre, email, teléfono, citas, gasto), comercios (datos, CIF, IBAN enmascarado, huecos, facturación),
   las últimas reservas de todos y la bandeja de **Soporte** con los mensajes del Centro de ayuda
   (con el email de quien escribe para responderle). El administrador no tiene acceso directo a las tablas: solo lee a
   través de funciones que comprueban su rol en cada llamada.
6. **Project Settings → API**: copia *Project URL* y la clave **anon / publishable** en `js/config.js`.
   ⚠️ Nunca uses la clave `service_role` / `sb_secret_…`: la app la detecta y se niega a arrancar.
7. Publica la carpeta en cualquier hosting estático (GitHub Pages, Netlify, Cloudflare Pages, Vercel).
   En Netlify/Cloudflare/Vercel se aplican además las cabeceras de `_headers` / `vercel.json`
   (HSTS, `frame-ancestors`, `nosniff`…). En GitHub Pages solo se aplica la CSP del `<meta>`.

## Modelo de seguridad

| Riesgo | Medida |
| --- | --- |
| Robo de tokens / claves en el código fuente | Solo se publica la clave *anon*, que es pública por diseño. Sin contraseñas, IBAN ni usuarios hardcodeados. Guardia contra la clave `service_role`. |
| Acceso a datos ajenos | RLS en todas las tablas: cada usuario solo lee lo suyo; los negocios solo ven reservas de sus huecos; el IBAN/CIF solo lo ve su dueño. `anon` no puede leer nada. |
| Manipular precios, PIN, roles o reservas desde la consola | `anon`/`authenticated` **no tienen INSERT/UPDATE/DELETE**. Toda escritura pasa por funciones RPC que validan identidad, rol, propiedad y rangos; el precio y el PIN (aleatorio criptográfico) se calculan en el servidor. |
| Escalada de privilegios al registrarse | El rol nunca se lee de `user_metadata`: todo registro es `cli`. Solo `admin_grant_admin` / `admin_make_business` (no expuestas por la API) o un administrador desde su panel cambian roles. |
| Overbooking / condiciones de carrera | `SELECT … FOR UPDATE` en la reserva + índice único parcial. Probado con 40 reservas simultáneas sobre 2 plazas. |
| Abuso / bots | Límites por usuario en las RPC (5 citas activas, 10 reservas/hora, 5 tickets/hora, 40 huecos/día, 5 tarjetas, 200 favoritos) + rate limits de Supabase Auth. |
| XSS | Todo dato se escapa al pintar; sin JS inline (delegación de eventos con lista blanca); CSP `script-src 'self'` que bloquea scripts inyectados aunque se colaran. |
| Inyección SQL | Consultas parametrizadas (PostgREST/RPC); funciones `security definer` con `search_path = ''`. |
| Datos de tarjeta | La web no pide ni guarda tarjetas: el cliente paga en el salón. |
| Cuentas | Contraseña mín. 8 con letras y números, confirmación por email, recuperación de contraseña, reautenticación para cambiar email/contraseña, cierre de sesión al cerrar el navegador opcional, exportación y borrado de cuenta (RGPD). |

## Escalabilidad

- Frontend estático → se sirve desde CDN, coste casi nulo por usuario.
- Consultas acotadas (`limit`), filtradas en el servidor y con **índices parciales** (`slots(starts_at) where status='live'`, etc.).
- Políticas RLS con `(select auth.uid())` para que Postgres lo evalúe una sola vez por consulta.
- **Realtime** con parches incrementales de la caché local en lugar de recargar todo; refresco al volver a la pestaña.
- Reservas atómicas en una sola llamada RPC (1 ida y vuelta).
- Supabase gestiona el pool de conexiones (Supavisor); para mucho tráfico basta subir el *compute* del proyecto.

## Pruebas

Requiere un Postgres local (no se ejecutan en producción):

```bash
psql -f supabase/tests/00_supabase_shim.sql
```

```bash
psql -f supabase/schema.sql
```

```bash
psql -f supabase/tests/10_security_tests.sql
```

```bash
supabase/tests/20_concurrency_test.sh 40
```

## Pendiente para producción real

- **Pagos online**: ahora solo existe "pagar en el salón". Para cobrar en la web, integra Stripe (Elements + Edge Function con webhook).
- **Avisos por WhatsApp / recordatorios**: se retiraron de la interfaz porque no se enviaban. Requieren una Edge Function con un proveedor (Twilio, WhatsApp Business API).
- **Reseñas y distancia a pie**: se retiraron porque no había forma de escribir reseñas ni de calcular la distancia real (haría falta la ubicación del usuario).
- Las columnas y funciones antiguas (radar, notificaciones, tarjetas, reseñas) siguen en `schema.sql` para no romper datos existentes; la web ya no las usa.
- **2FA**: se retiró el interruptor que no hacía nada; Supabase ofrece MFA TOTP si se quiere añadir.
- El historial de git contiene la versión antigua con contraseñas `123` y datos de ejemplo ficticios; no son credenciales reales, pero no reutilices esos valores.
