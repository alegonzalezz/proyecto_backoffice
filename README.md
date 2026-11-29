# Backoffice interno

Aplicación web SSR en español para gestionar **Empleados**, **Clientes**, **Herramientas** y **Asignaciones** (con historial de entregas/devoluciones y baja lógica).

- **URL de producción:** https://backoffice.solsoftgonzalez.com.ar
- **Stack:** SvelteKit 3 (TypeScript, SSR) + `@sveltejs/adapter-cloudflare` (Cloudflare Workers) + Supabase (Postgres) + Zod + Cloudflare Access (One-time PIN).

---

## Arquitectura y seguridad

- **Sin backend separado:** los `+page.server.ts` y `hooks.server.ts` ejecutan en Cloudflare Workers y consultan Supabase directamente desde `src/lib/server/`. Ninguna credencial llega al navegador.
- **Autenticación con Cloudflare Access:**
  - El dominio `backoffice.solsoftgonzalez.com.ar` está protegido por una aplicación Self-Hosted de Cloudflare Zero Trust con login **One-time PIN** y política **Allow** por lista explícita de emails.
  - `workers_dev = false` deshabilita el subdominio público `*.workers.dev`; el único ingreso es por el dominio propio.
  - [hooks.server.ts](src/hooks.server.ts) valida la firma RS256 del JWT (`Cf-Access-Jwt-Assertion`) contra el JWKS del team domain (`${CF_ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`), `iss`, `aud`, `exp` y `iat`.
  - **Vencimiento a medianoche (hora Argentina):** Access emite sesiones de 24 h; si el día calendario de `iat` en `America/Argentina/Buenos_Aires` no coincide con el día actual, el Worker redirige `302` a `/cdn-cgi/access/logout` para forzar re-login con PIN.
- **Base de datos (Supabase):**
  - RLS activado en las 4 tablas (`empleados`, `clientes`, `herramientas`, `asignaciones`) **sin policies públicas** (inaccesible con la `anon`/publishable key).
  - Todas las tablas implementan soft delete (`deleted_at`), `created_at` y trigger `updated_at`.
- **Hardening HTTP:**
  - `Content-Security-Policy` estricta con nonce automático por request configurada en [vite.config.ts](vite.config.ts).
  - Protección CSRF de SvelteKit activa (`trustedOrigins: []`).
  - Headers `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` y `Cache-Control: private, no-store` aplicados en [security.ts](src/lib/server/security.ts).
  - Todas las mutaciones usan **form actions** (`POST`) y funcionan incluso con JavaScript deshabilitado.

---

## Requisitos

- Node.js 22+ y npm
- Cuenta de Cloudflare (Workers + Zero Trust Free) autenticada con `npx wrangler login`
- Proyecto de Supabase (Postgres, región recomendada: São Paulo)

---

## Puesta en marcha en local

1. Instalar dependencias:

   ```bash
   npm install
   ```

2. Crear `.dev.vars` en la raíz a partir de `.dev.vars.example`:

   ```bash
   cp .dev.vars.example .dev.vars
   ```

3. Completar las variables en `.dev.vars` (nunca se commitea; está en `.gitignore`):

   ```dotenv
   SUPABASE_URL="https://<tu-project-ref>.supabase.co"
   SUPABASE_SERVICE_ROLE_KEY="<tu-secret-o-service-role-key>"
   CF_ACCESS_TEAM_DOMAIN="https://solsoftgonzalez.cloudflareaccess.com"
   CF_ACCESS_AUD="<tu-aud-tag>"

   # Solo desarrollo local (ignorado completamente en producción)
   DEV_BYPASS_ACCESS="true"
   DEV_USER_EMAIL="dev@solsoftgonzalez.com.ar"
   ```

4. Levantar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
   Disponible en `http://localhost:5173`.

### Scripts útiles

| Comando          | Descripción                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| `npm run dev`    | Servidor local con emulación de Cloudflare Workers (`.dev.vars`)                                  |
| `npm run check`  | Chequeo de tipos (`svelte-kit sync && svelte-check`)                                              |
| `npm run lint`   | Validación de formato (Prettier) y ESLint                                                         |
| `npm run format` | Formatea el proyecto con Prettier                                                                 |
| `npm test`       | Tests unitarios (JWT Access RS256, regla de medianoche con reloj simulado y headers de seguridad) |
| `npm run build`  | Build de producción para Cloudflare Workers                                                       |
| `npm run deploy` | Build + despliegue manual con `wrangler deploy`                                                   |

---

## Base de datos (Supabase)

Las migraciones y datos de ejemplo están versionados en `supabase/`:

- Esquema inicial, índices, trigger `updated_at` y RLS: `supabase/migrations/20261127000001_initial_schema.sql`
- Esquema del calendario semanal de citas (`citas`, `citas_empleados`): `supabase/migrations/20261127000002_citas.sql`
- Horas semanales en clientes y salario ARS en empleados: `supabase/migrations/20261127000003_clientes_horas_empleados_salario.sql`
- Módulo de proveedores (qué vende, zona, envío en el día, contacto y CBU/CVU): `supabase/migrations/20261129000001_proveedores.sql`
- Datos ficticios en español (idempotentes): `supabase/seed.sql`, `supabase/seed_citas.sql` y `supabase/seed_proveedores.sql`

Para aplicarlos en un proyecto nuevo, ejecutar primero la migración y luego el seed desde el **SQL Editor** de Supabase.

### Reactivar Supabase si se pausa (plan Free)

En el plan Free de Supabase, el proyecto se pausa automáticamente tras **7 días sin actividad**. Si la app muestra un error de conexión a la base de datos:

1. Entrar a https://supabase.com/dashboard y abrir el proyecto.
2. Hacer clic en **Restore project** (Restaurar proyecto).
3. Esperar 1–2 minutos a que Postgres vuelva a estar activo; los datos y el esquema se conservan intactos.
4. No hace falta redesplegar el Worker.

---

## Variables de producción y despliegue manual

Las credenciales de producción se guardan como **Cloudflare Secrets** (nunca en `wrangler.toml` ni en git):

```bash
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put CF_ACCESS_TEAM_DOMAIN
npx wrangler secret put CF_ACCESS_AUD
```

> **Rotación de keys:** si rotás la `Secret key` / `service_role` en Supabase (_Project Settings → API Keys_), actualizala en `.dev.vars` y ejecutá `npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY`.

Para desplegar una nueva versión en https://backoffice.solsoftgonzalez.com.ar:

```bash
npm run check && npm run lint && npm test && npm run deploy
```

### Presupuesto del plan Free de Cloudflare Workers

- **Tamaño del bundle:** límite de `3 MB` comprimido (`gzip`). Este proyecto sube ~`317 KiB` gzip (~10 % del límite).
- **CPU por request:** límite de `10 ms` de CPU sincrónica (el tiempo de espera de red a Supabase/JWKS no consume CPU). La verificación RS256 usa Web Crypto nativo con caché de JWKS de 10 min (< 1 ms de CPU) y todas las consultas están paginadas e indexadas en Postgres.
