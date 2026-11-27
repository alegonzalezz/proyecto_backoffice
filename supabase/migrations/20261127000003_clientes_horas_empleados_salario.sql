-- Fase 7: Horas semanales en clientes y salario (ARS) en empleados

alter table public.clientes
	add column if not exists horas_semanales numeric(5, 2) not null default 0;

alter table public.clientes
	drop constraint if exists clientes_horas_semanales_chk;

alter table public.clientes
	add constraint clientes_horas_semanales_chk
	check (horas_semanales >= 0 and horas_semanales <= 168);

alter table public.empleados
	add column if not exists salario numeric(12, 2) not null default 0;

alter table public.empleados
	drop constraint if exists empleados_salario_chk;

alter table public.empleados
	add constraint empleados_salario_chk
	check (salario >= 0);

-- Actualizar datos ficticios del seed si todavía están en 0
update public.clientes set horas_semanales = 12 where id = '20000000-0000-4000-8000-000000000001' and horas_semanales = 0;
update public.clientes set horas_semanales = 8 where id = '20000000-0000-4000-8000-000000000002' and horas_semanales = 0;
update public.clientes set horas_semanales = 4 where id = '20000000-0000-4000-8000-000000000003' and horas_semanales = 0;
update public.clientes set horas_semanales = 10 where id = '20000000-0000-4000-8000-000000000004' and horas_semanales = 0;
update public.clientes set horas_semanales = 0 where id = '20000000-0000-4000-8000-000000000005' and horas_semanales = 0;
update public.clientes set horas_semanales = 6 where id = '20000000-0000-4000-8000-000000000006' and horas_semanales = 0;

update public.empleados set salario = 2450000 where id = '10000000-0000-4000-8000-000000000001' and salario = 0;
update public.empleados set salario = 1650000 where id = '10000000-0000-4000-8000-000000000002' and salario = 0;
update public.empleados set salario = 1820000 where id = '10000000-0000-4000-8000-000000000003' and salario = 0;
update public.empleados set salario = 2100000 where id = '10000000-0000-4000-8000-000000000004' and salario = 0;
update public.empleados set salario = 1480000 where id = '10000000-0000-4000-8000-000000000005' and salario = 0;
update public.empleados set salario = 1590000 where id = '10000000-0000-4000-8000-000000000006' and salario = 0;
update public.empleados set salario = 1950000 where id = '10000000-0000-4000-8000-000000000007' and salario = 0;
update public.empleados set salario = 1250000 where id = '10000000-0000-4000-8000-000000000008' and salario = 0;
