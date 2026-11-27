-- Seed de citas de ejemplo ubicadas en la semana calendario actual (Lunes a Domingo, hora Argentina)
-- Idempotente mediante UUIDs deterministas.

with semana as (
	select date_trunc('week', (now() at time zone 'America/Argentina/Buenos_Aires')::date)::date as lunes
)
insert into public.citas (id, cliente_id, fecha, hora_inicio, hora_fin, estado, comentario_estado, observaciones)
select
	v.id::uuid,
	v.cliente_id::uuid,
	s.lunes + v.offset_dias,
	v.hora_inicio::time,
	v.hora_fin::time,
	v.estado::public.estado_cita,
	v.comentario_estado,
	v.observaciones
from semana s
cross join (
	values
		(
			'50000000-0000-4000-8000-000000000001',
			'20000000-0000-4000-8000-000000000001',
			0,
			'09:00',
			'10:30',
			'finalizada',
			'Trabajo entregado y firmado por jefe de planta.',
			'Mantenimiento preventivo de tableros eléctricos en nave 2.'
		),
		(
			'50000000-0000-4000-8000-000000000002',
			'20000000-0000-4000-8000-000000000002',
			1,
			'10:00',
			'12:00',
			'finalizada',
			null,
			'Instalación de red y verificación de puestos de despacho.'
		),
		(
			'50000000-0000-4000-8000-000000000003',
			'20000000-0000-4000-8000-000000000003',
			2,
			'14:00',
			'15:30',
			'suspendida',
			'El cliente pidió reprogramar por corte de luz en el edificio.',
			'Revisión de servidores y backup mensual.'
		),
		(
			'50000000-0000-4000-8000-000000000004',
			'20000000-0000-4000-8000-000000000004',
			3,
			'09:30',
			'11:30',
			'pendiente',
			null,
			'Relevamiento técnico de planta y medición térmica.'
		),
		(
			'50000000-0000-4000-8000-000000000005',
			'20000000-0000-4000-8000-000000000006',
			3,
			'10:00',
			'11:00',
			'pendiente',
			null,
			'Capacitación a personal administrativo sobre nuevos equipos.'
		),
		(
			'50000000-0000-4000-8000-000000000006',
			'20000000-0000-4000-8000-000000000001',
			4,
			'15:00',
			'17:00',
			'pendiente',
			null,
			'Control de puesta a tierra y entrega de informe final.'
		)
) as v(id, cliente_id, offset_dias, hora_inicio, hora_fin, estado, comentario_estado, observaciones)
on conflict (id) do nothing;

insert into public.citas_empleados (cita_id, empleado_id)
values
	-- Cita 1: cuadrilla de 2 empleados
	('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002'),
	('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000004'),
	-- Cita 2: cuadrilla de 2 empleados
	('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001'),
	('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000005'),
	-- Cita 3 (suspendida)
	('50000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000005'),
	-- Cita 4 (jueves 09:30-11:30, cuadrilla de 2)
	('50000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002'),
	('50000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004'),
	-- Cita 5 (jueves 10:00-11:00, otro empleado en paralelo para mostrar columnas lado a lado)
	('50000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000007'),
	-- Cita 6 (viernes)
	('50000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000004')
on conflict (cita_id, empleado_id) do nothing;
