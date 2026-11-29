# Roadmap – Backoffice de ejemplo

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Framework | SvelteKit con SSR, adapter `@sveltejs/adapter-cloudflare` (Workers) |
| Hosting | Cloudflare Workers, plan free (bundle ≤ 3 MB, 10 ms CPU por request) |
| Base de datos | Supabase (Postgres), proyecto nuevo, región sugerida: São Paulo |
| Backend | Ninguno. El SSR (`+page.server.ts`, `hooks.server.ts`) consulta Supabase directo |
| Credenciales | Cloudflare Secrets (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`). Nunca llegan al navegador |
| Acceso | Cloudflare Access con one-time PIN a emails del dominio propio (reenvían a Gmail) |
| Sesión | Vence a las 23:59:59 (America/Argentina/Buenos_Aires) |
| Permisos | Todos los usuarios habilitados tienen los mismos permisos |
| Idioma | Español |
| Auditoría | Fuera de alcance por ahora |
| Despliegue | `wrangler deploy` manual; GitHub/CI queda para más adelante |

## Entidades

- **Empleados:** nombre, apellido, email, puesto, área, fecha de ingreso, estado.
- **Clientes:** razón social, CUIT, contacto, email, teléfono, dirección, estado.
- **Herramientas:** nombre, código/serie, categoría, estado.
- **Asignaciones:** herramienta, empleado, fecha de entrega, fecha de devolución (da el historial).
- Todas con soft delete (`deleted_at`), `created_at` y `updated_at`.

## Riesgos y mitigaciones

- **Sesión hasta medianoche:** Access solo ofrece duraciones fijas. Se configura 24 h y el SSR valida el JWT (`Cf-Access-Jwt-Assertion`): si `iat` cae en un día anterior (hora Argentina), se fuerza re-login.
- **`service_role` salta RLS:** toda la seguridad depende de Access y del SSR. Mitigaciones: RLS activado sin policies públicas, la key solo en secrets, validación del JWT de Access en cada request y que el Worker no sea accesible por otra vía.
- **`workers.dev` expuesto:** se deshabilita para que el único acceso sea por el dominio protegido por Access.
- **Límite de CPU (10 ms) en free:** queries simples, paginación en servidor, sin procesamiento pesado.
- **Supabase free se pausa a los 7 días sin actividad:** documentar cómo reactivarlo; opcional, un cron liviano.
- **Códigos de Access vía reenvío:** pueden demorar o caer en spam. Verificarlo en la Fase 4.

---

## Fase 0 – Proyecto base
- [x] Scaffold de SvelteKit (TypeScript) con adapter de Cloudflare
- [x] `wrangler.toml` (nombre, compatibility date, `workers_dev = false`)
- [x] Estructura de carpetas, lint y formato
- [x] `.gitignore` (incluye `.dev.vars`) y `.dev.vars.example`
- [x] Layout base en español (navegación: Empleados, Clientes, Herramientas)

**Listo cuando:** `npm run dev` levanta y se despliega un "hola mundo" SSR con `wrangler deploy`.

## Fase 1 – Supabase y esquema
- [x] Crear el proyecto en Supabase (región São Paulo)
- [x] Migraciones SQL versionadas en `supabase/migrations/`
- [x] Tablas: `empleados`, `clientes`, `herramientas`, `asignaciones`
- [x] Constraints: CUIT y email únicos, enums de estado, claves foráneas
- [x] Índices para búsqueda y filtros
- [x] Trigger de `updated_at`
- [x] RLS activado en todas las tablas, sin policies públicas
- [x] Seed con datos ficticios en español

**Listo cuando:** el esquema está aplicado, el seed cargado y las tablas no son accesibles con la `anon` key.

## Fase 2 – Capa de datos en el servidor
- [x] Cliente de Supabase solo en `$lib/server`, creado por request con las credenciales de `platform.env`
- [x] Repositorios por entidad (list, get, create, update, soft delete)
- [x] Paginación y búsqueda en servidor
- [x] Validación de entradas (zod) y manejo de errores
- [x] Verificación de que no se filtran secretos al bundle del cliente

**Listo cuando:** las funciones de datos devuelven resultados correctos usando `.dev.vars` en local.

## Fase 3 – CRUD de las tres entidades
- [x] Empleados: listado con búsqueda/paginación, alta, edición, baja lógica, detalle
- [x] Clientes: ídem
- [x] Herramientas: ídem, más asignar y devolver
- [x] Detalle de empleado con sus herramientas asignadas, e historial por herramienta
- [x] Mutaciones con form actions (funcionan sin JS)
- [x] Estados vacíos, mensajes de error y confirmación de borrado en español

**Listo cuando:** se puede operar todo el flujo de punta a punta en local y en el Worker desplegado.

## Fase 4 – Cloudflare Access y sesión hasta medianoche
- [x] Dominio/subdominio apuntando al Worker (custom domain) — `backoffice.solsoftgonzalez.com.ar`
- [x] Aplicación de Access sobre ese hostname
- [x] Método de login: one-time PIN
- [x] Política Allow con la lista explícita de emails
- [x] Duración de sesión de Access: 24 h
- [x] En `hooks.server.ts`: validar la firma del JWT de Access (JWKS del team domain y `aud`)
- [x] Rechazar requests sin JWT válido
- [x] Regla de medianoche: si el día de `iat` en Buenos Aires ≠ hoy, redirigir al logout de Access (`/cdn-cgi/access/logout`)
- [x] Probar el flujo con un email que reenvía a Gmail (llegada del PIN, spam, vencimiento)

**Listo cuando:** un usuario no listado no entra, uno listado sí, y la sesión iniciada hoy deja de servir al día siguiente (probado con un reloj simulado).

## Fase 5 – Hardening y despliegue
- [x] Cargar secrets con `wrangler secret put`
- [x] Headers de seguridad (CSP, X-Frame-Options, etc.)
- [x] Protección CSRF de SvelteKit activa
- [x] Verificar que `workers.dev` está deshabilitado
- [x] Revisar tamaño del bundle frente al límite de 3 MB
- [x] Revisar CPU por request frente al límite de 10 ms
- [x] README con puesta en marcha, variables, despliegue y reactivación de Supabase

**Listo cuando:** la app está en producción en el dominio, protegida por Access, sin exposición directa.

## Fase 6 – Calendario semanal de citas
- [x] Migración SQL: tablas `citas` y `citas_empleados`, enum `estado_cita` (`pendiente`, `finalizada`, `suspendida`), constraints (bloques de 30 min 07:00–21:00, comentario obligatorio si suspendida, observaciones máx. 100 caracteres), índices, trigger `updated_at` y RLS sin policies públicas
- [x] Seed de citas de ejemplo para la semana actual
- [x] Repositorio `citas.ts` con validación Zod, soporte multi-empleado (cuadrilla) y bloqueo de superposición por empleado (salvo citas suspendidas)
- [x] Vista calendario semanal (Lunes a Domingo, 07:00–21:00 cada 30 min) estilo Google Calendar con navegación entre semanas, filtros y alta rápida haciendo clic en un horario
- [x] Alta, edición, detalle, cambio de estado (pendiente / finalizada / suspendida con comentario) y baja lógica con form actions sin JS
- [x] Tests unitarios de solapamiento, validación de estados/observaciones y cálculo de semanas

**Listo cuando:** se pueden ver y navegar semanas, cargar citas con uno o varios empleados, bloquear solapamientos del mismo empleado y gestionar estados/comentarios/observaciones en local y en producción.

## Fase 7 – Menú lateral, horas semanales en clientes y salario en empleados
- [x] Menú lateral izquierdo con 3 botones de control (Expandir / Minimizar solo íconos / Ocultar) y persistencia local
- [x] Clientes: dirección visible en listado/detalle y nuevo campo `horas_semanales` (0 a 168 hs/sem) con migración SQL y validación Zod
- [x] Empleados: nuevo campo `salario` en pesos argentinos (ARS) con migración SQL, validación Zod y formato monetario `es-AR`
- [x] Tests unitarios de validación y formateo

## Fase 8 – Módulo de Proveedores y Reporte PDF de Clientes
- [x] Historial mensual de citas en detalle de cliente con totales de horas efectuadas/pendientes/canceladas y descarga de PDF 100% en cliente (`jspdf` + `jspdf-autotable`)
- [x] Migración SQL y seed de `proveedores` (qué vende, rubro, zona, envío en el día, retiro en local, teléfono, email, CBU/CVU de 22 dígitos, alias, condición de pago, RLS)
- [x] CRUD completo de `/proveedores` con búsqueda por producto/zona, filtro de envío en el día, botón WhatsApp y copiado rápido de CBU/CVU y alias
- [x] Tests unitarios de validación de proveedores y reporte mensual

## Más adelante (fuera de alcance por ahora)
- Auditoría de cambios (quién creó o modificó)
- Roles y permisos
- GitHub con deploy automático (Workers Builds)
- Exportación a CSV
- Tests end-to-end
