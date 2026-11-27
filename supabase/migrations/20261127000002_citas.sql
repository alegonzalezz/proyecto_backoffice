-- Fase 6: Calendario semanal de citas (multi-empleado / cuadrilla)
-- Bloques de 30 minutos entre 07:00 y 21:00
-- Estados: pendiente, finalizada (comentario opcional), suspendida (comentario obligatorio)
-- Observaciones: máximo 100 caracteres

create type public.estado_cita as enum ('pendiente', 'finalizada', 'suspendida');

create table public.citas (
	id uuid primary key default gen_random_uuid(),
	cliente_id uuid not null references public.clientes (id) on delete restrict,
	fecha date not null,
	hora_inicio time not null,
	hora_fin time not null,
	estado public.estado_cita not null default 'pendiente',
	comentario_estado text,
	observaciones text,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	deleted_at timestamptz,
	constraint citas_horario_valido_chk check (
		hora_fin > hora_inicio
		and hora_inicio >= time '07:00'
		and hora_fin <= time '21:00'
		and extract(minute from hora_inicio) in (0, 30)
		and extract(second from hora_inicio) = 0
		and extract(minute from hora_fin) in (0, 30)
		and extract(second from hora_fin) = 0
	),
	constraint citas_comentario_suspendida_chk check (
		estado <> 'suspendida'
		or (comentario_estado is not null and btrim(comentario_estado) <> '')
	),
	constraint citas_observaciones_len_chk check (
		observaciones is null or char_length(observaciones) <= 100
	)
);

create index citas_fecha_horario_idx
	on public.citas (fecha, hora_inicio)
	where deleted_at is null;

create index citas_cliente_idx
	on public.citas (cliente_id, fecha desc)
	where deleted_at is null;

create index citas_estado_fecha_idx
	on public.citas (estado, fecha)
	where deleted_at is null;

create trigger trg_citas_updated_at
	before update on public.citas
	for each row
	execute function public.set_updated_at();

create table public.citas_empleados (
	cita_id uuid not null references public.citas (id) on delete cascade,
	empleado_id uuid not null references public.empleados (id) on delete restrict,
	created_at timestamptz not null default now(),
	primary key (cita_id, empleado_id)
);

create index citas_empleados_empleado_idx
	on public.citas_empleados (empleado_id);

-- RLS activado sin policies públicas (solo service_role desde SSR)
alter table public.citas enable row level security;
alter table public.citas_empleados enable row level security;
