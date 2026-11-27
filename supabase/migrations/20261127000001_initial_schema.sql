-- Fase 1: Esquema inicial del Backoffice
-- Tablas: empleados, clientes, herramientas, asignaciones
-- Soft delete (deleted_at), auditoría temporal (created_at, updated_at),
-- constraints de integridad, índices de búsqueda/filtro y RLS sin policies públicas.

create extension if not exists pg_trgm;

-- ============================================================================
-- Enums de estado
-- ============================================================================

create type public.estado_empleado as enum ('activo', 'inactivo', 'licencia');
create type public.estado_cliente as enum ('activo', 'inactivo');
create type public.estado_herramienta as enum ('disponible', 'asignada', 'mantenimiento', 'baja');

-- ============================================================================
-- Función y trigger para updated_at
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

-- ============================================================================
-- Tabla: empleados
-- ============================================================================

create table public.empleados (
	id uuid primary key default gen_random_uuid(),
	nombre text not null check (btrim(nombre) <> ''),
	apellido text not null check (btrim(apellido) <> ''),
	email text not null check (btrim(email) <> ''),
	puesto text not null check (btrim(puesto) <> ''),
	area text not null check (btrim(area) <> ''),
	fecha_ingreso date not null,
	estado public.estado_empleado not null default 'activo',
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	deleted_at timestamptz
);

create unique index empleados_email_activo_uidx
	on public.empleados (lower(email))
	where deleted_at is null;

create index empleados_estado_idx
	on public.empleados (estado)
	where deleted_at is null;

create index empleados_area_idx
	on public.empleados (area)
	where deleted_at is null;

create index empleados_created_at_idx
	on public.empleados (created_at desc)
	where deleted_at is null;

create index empleados_nombre_trgm_idx
	on public.empleados using gin (nombre gin_trgm_ops);

create index empleados_apellido_trgm_idx
	on public.empleados using gin (apellido gin_trgm_ops);

create index empleados_email_trgm_idx
	on public.empleados using gin (email gin_trgm_ops);

create trigger trg_empleados_updated_at
	before update on public.empleados
	for each row
	execute function public.set_updated_at();

-- ============================================================================
-- Tabla: clientes
-- ============================================================================

create table public.clientes (
	id uuid primary key default gen_random_uuid(),
	razon_social text not null check (btrim(razon_social) <> ''),
	cuit text not null check (cuit ~ '^[0-9]{2}-[0-9]{8}-[0-9]$'),
	contacto text not null check (btrim(contacto) <> ''),
	email text not null check (btrim(email) <> ''),
	telefono text,
	direccion text,
	estado public.estado_cliente not null default 'activo',
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	deleted_at timestamptz
);

create unique index clientes_cuit_activo_uidx
	on public.clientes (cuit)
	where deleted_at is null;

create unique index clientes_email_activo_uidx
	on public.clientes (lower(email))
	where deleted_at is null;

create index clientes_estado_idx
	on public.clientes (estado)
	where deleted_at is null;

create index clientes_created_at_idx
	on public.clientes (created_at desc)
	where deleted_at is null;

create index clientes_razon_social_trgm_idx
	on public.clientes using gin (razon_social gin_trgm_ops);

create index clientes_contacto_trgm_idx
	on public.clientes using gin (contacto gin_trgm_ops);

create index clientes_email_trgm_idx
	on public.clientes using gin (email gin_trgm_ops);

create trigger trg_clientes_updated_at
	before update on public.clientes
	for each row
	execute function public.set_updated_at();

-- ============================================================================
-- Tabla: herramientas
-- ============================================================================

create table public.herramientas (
	id uuid primary key default gen_random_uuid(),
	nombre text not null check (btrim(nombre) <> ''),
	codigo_serie text not null check (btrim(codigo_serie) <> ''),
	categoria text not null check (btrim(categoria) <> ''),
	estado public.estado_herramienta not null default 'disponible',
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	deleted_at timestamptz
);

create unique index herramientas_codigo_serie_activo_uidx
	on public.herramientas (lower(codigo_serie))
	where deleted_at is null;

create index herramientas_estado_idx
	on public.herramientas (estado)
	where deleted_at is null;

create index herramientas_categoria_idx
	on public.herramientas (categoria)
	where deleted_at is null;

create index herramientas_created_at_idx
	on public.herramientas (created_at desc)
	where deleted_at is null;

create index herramientas_nombre_trgm_idx
	on public.herramientas using gin (nombre gin_trgm_ops);

create index herramientas_codigo_serie_trgm_idx
	on public.herramientas using gin (codigo_serie gin_trgm_ops);

create trigger trg_herramientas_updated_at
	before update on public.herramientas
	for each row
	execute function public.set_updated_at();

-- ============================================================================
-- Tabla: asignaciones
-- ============================================================================

create table public.asignaciones (
	id uuid primary key default gen_random_uuid(),
	herramienta_id uuid not null references public.herramientas (id) on delete restrict,
	empleado_id uuid not null references public.empleados (id) on delete restrict,
	fecha_entrega date not null default current_date,
	fecha_devolucion date,
	observaciones text,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	deleted_at timestamptz,
	constraint asignaciones_fechas_chk
		check (fecha_devolucion is null or fecha_devolucion >= fecha_entrega)
);

-- Impide que una misma herramienta tenga dos asignaciones activas simultáneas
create unique index asignaciones_herramienta_activa_uidx
	on public.asignaciones (herramienta_id)
	where fecha_devolucion is null and deleted_at is null;

create index asignaciones_herramienta_historial_idx
	on public.asignaciones (herramienta_id, fecha_entrega desc)
	where deleted_at is null;

create index asignaciones_empleado_historial_idx
	on public.asignaciones (empleado_id, fecha_entrega desc)
	where deleted_at is null;

create trigger trg_asignaciones_updated_at
	before update on public.asignaciones
	for each row
	execute function public.set_updated_at();

-- ============================================================================
-- Row Level Security (RLS): activado en todas las tablas, sin policies públicas
-- Solo accesible mediante service_role desde el SSR del Worker.
-- ============================================================================

alter table public.empleados enable row level security;
alter table public.clientes enable row level security;
alter table public.herramientas enable row level security;
alter table public.asignaciones enable row level security;
