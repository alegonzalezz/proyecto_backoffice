import { redirect } from '@sveltejs/kit';
import {
	addMinutesToTime,
	getWeekStartMonday,
	isValidCalendarIsoDate,
	START_TIME_OPTIONS
} from '#lib/calendar.ts';
import { todayBuenosAiresInput } from '#lib/format.ts';
import { isDataError } from '#lib/server/errors.ts';
import { actionErrorResponse, getFormString } from '#lib/server/form.ts';
import { createCita, listClientes, listEmpleados } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions, PageServerLoad } from './$types';

const START_SET = new Set(START_TIME_OPTIONS);

export const load: PageServerLoad = async ({ platform, url }) => {
	const fechaParam = url.searchParams.get('fecha')?.trim() ?? '';
	const horaParam = url.searchParams.get('hora_inicio')?.trim() ?? '';
	const clienteIdParam = url.searchParams.get('cliente_id')?.trim() ?? '';

	const fechaInicial = isValidCalendarIsoDate(fechaParam) ? fechaParam : todayBuenosAiresInput();
	const horaInicioInicial = START_SET.has(horaParam) ? horaParam : '09:00';
	const horaFinInicial = addMinutesToTime(horaInicioInicial, 60);

	try {
		const supabase = createSupabaseServerClient(platform);
		const [clientesRes, empleadosRes] = await Promise.all([
			listClientes(supabase, { page: 1, pageSize: 50, estado: 'activo' }),
			listEmpleados(supabase, { page: 1, pageSize: 50 })
		]);

		return {
			clientes: clientesRes.items,
			empleados: empleadosRes.items.filter((e) => e.estado !== 'inactivo'),
			defaults: {
				cliente_id: clienteIdParam,
				fecha: fechaInicial,
				hora_inicio: horaInicioInicial,
				hora_fin: horaFinInicial
			},
			loadError: null as string | null
		};
	} catch (err) {
		return {
			clientes: [],
			empleados: [],
			defaults: {
				cliente_id: clienteIdParam,
				fecha: fechaInicial,
				hora_inicio: horaInicioInicial,
				hora_fin: horaFinInicial
			},
			loadError: isDataError(err) ? err.message : 'No se pudieron cargar clientes y empleados.'
		};
	}
};

export const actions: Actions = {
	default: async ({ request, platform }) => {
		const formData = await request.formData();
		const empleadoIds = formData
			.getAll('empleado_ids')
			.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);

		const values = {
			cliente_id: getFormString(formData, 'cliente_id'),
			empleado_ids_csv: empleadoIds.join(','),
			fecha: getFormString(formData, 'fecha'),
			hora_inicio: getFormString(formData, 'hora_inicio'),
			hora_fin: getFormString(formData, 'hora_fin'),
			observaciones: getFormString(formData, 'observaciones')
		};

		let lunesSemana: string;
		try {
			const supabase = createSupabaseServerClient(platform);
			const creada = await createCita(supabase, {
				cliente_id: values.cliente_id,
				empleado_ids: empleadoIds,
				fecha: values.fecha,
				hora_inicio: values.hora_inicio,
				hora_fin: values.hora_fin,
				observaciones: values.observaciones
			});
			lunesSemana = getWeekStartMonday(creada.fecha);
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/citas?semana=${encodeURIComponent(lunesSemana)}&creada=1`);
	}
};
