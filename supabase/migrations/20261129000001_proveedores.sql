-- Fase 8: Módulo de Proveedores (qué vende, zona, envío en el día, contacto y datos bancarios CBU/CVU)

create type public.estado_proveedor as enum ('activo', 'inactivo');

create table public.proveedores (
	id uuid primary key default gen_random_uuid(),
	razon_social text not null check (btrim(razon_social) <> ''),
	cuit text,
	rubro text not null check (btrim(rubro) <> ''),
	que_vende text not null check (btrim(que_vende) <> ''),
	zona text not null check (btrim(zona) <> ''),
	direccion text,
	horario_atencion text,
	contacto text,
	telefono text,
	email text,
	cbu_cvu text,
	alias_pago text,
	envio_en_el_dia boolean not null default false,
	retiro_en_local boolean not null default true,
	condicion_pago text,
	notas text,
	estado public.estado_proveedor not null default 'activo',
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	deleted_at timestamptz,
	constraint proveedores_cuit_chk
		check (cuit is null or cuit ~ '^[0-9]{2}-[0-9]{8}-[0-9]$'),
	constraint proveedores_cbu_cvu_chk
		check (cbu_cvu is null or cbu_cvu ~ '^[0-9]{22}$')
);

create unique index proveedores_cuit_activo_uidx
	on public.proveedores (cuit)
	where cuit is not null and deleted_at is null;

create index proveedores_estado_idx
	on public.proveedores (estado)
	where deleted_at is null;

create index proveedores_rubro_idx
	on public.proveedores (rubro)
	where deleted_at is null;

create index proveedores_envio_dia_idx
	on public.proveedores (envio_en_el_dia)
	where deleted_at is null;

create index proveedores_razon_social_trgm_idx
	on public.proveedores using gin (razon_social gin_trgm_ops);

create index proveedores_que_vende_trgm_idx
	on public.proveedores using gin (que_vende gin_trgm_ops);

create index proveedores_zona_trgm_idx
	on public.proveedores using gin (zona gin_trgm_ops);

create trigger trg_proveedores_updated_at
	before update on public.proveedores
	for each row
	execute function public.set_updated_at();

-- RLS activado sin policies públicas (solo service_role desde SSR)
alter table public.proveedores enable row level security;
