import { error, redirect } from '@sveltejs/kit';
import type { EstadoCita } from '#lib/server/database.types.ts';
import { isDataError } from '#lib/server/errors.ts';
import { actionErrorResponse, getFormString } from '#lib/server/form.ts';
import {
	getCitaById,
	listClientes,
	listEmpleados,
	updateCita
} from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform }) => {
	let cita;
	let clientes;
	let empleados;

	try {
		const supabase = createSupabaseServerClient(platform);
		const [citaRes, clientesRes, empleadosRes] = await Promise.all([
			getCitaById(supabase, params.id),
			listClientes(supabase, { page: 1, pageSize: 50 }),
			listEmpleados(supabase, { page: 1, pageSize: 50 })
		]);

		cita = citaRes;
		clientes = clientesRes.items;
		empleados = empleadosRes.items;
	} catch (err) {
		if (isDataError(err) && err.code === 'VALIDATION_ERROR') {
			error(404, 'Cita no encontrada.');
		}
		error(500, isDataError(err) ? err.message : 'No se pudo cargar la cita.');
	}

	if (!cita) {
		error(404, 'Cita no encontrada.');
	}

	const asignadosSet = new Set(cita.empleados.map((e) => e.id));
	const empleadosDisponibles = empleados.filter(
		(e) => e.estado !== 'inactivo' || asignadosSet.has(e.id)
	);

	return {
		cita,
		clientes,
		empleados: empleadosDisponibles
	};
};

export const actions: Actions = {
	default: async ({ request, params, platform }) => {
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
			estado: getFormString(formData, 'estado') || 'pendiente',
			comentario_estado: getFormString(formData, 'comentario_estado'),
			observaciones: getFormString(formData, 'observaciones')
		};

		try {
			const supabase = createSupabaseServerClient(platform);
			await updateCita(supabase, params.id, {
				cliente_id: values.cliente_id,
				empleado_ids: empleadoIds,
				fecha: values.fecha,
				hora_inicio: values.hora_inicio,
				hora_fin: values.hora_fin,
				estado: values.estado as EstadoCita,
				comentario_estado: values.comentario_estado,
				observaciones: values.observaciones
			});
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/citas/${params.id}?actualizada=1`);
	}
};
