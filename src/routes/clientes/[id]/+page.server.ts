import { error, redirect } from '@sveltejs/kit';
import {
	currentMonthBuenosAires,
	getMonthRange,
	isValidMonthKey,
	summarizeCitas
} from '#lib/citas-report.ts';
import type { CitaConRelaciones } from '#lib/server/database.types.ts';
import { isDataError } from '#lib/server/errors.ts';
import { actionErrorResponse } from '#lib/server/form.ts';
import {
	getClienteById,
	listCitasByCliente,
	softDeleteCliente
} from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform, url }) => {
	const mesActual = currentMonthBuenosAires();
	const mesParam = url.searchParams.get('mes')?.trim() ?? '';
	const verTodo = mesParam === 'todos';
	const mesSeleccionado = !verTodo && isValidMonthKey(mesParam) ? mesParam : mesActual;
	const rango = getMonthRange(mesSeleccionado);

	let cliente;
	let citas: CitaConRelaciones[] = [];

	try {
		const supabase = createSupabaseServerClient(platform);
		cliente = await getClienteById(supabase, params.id);

		if (cliente) {
			citas = await listCitasByCliente(supabase, {
				clienteId: cliente.id,
				fechaDesde: verTodo ? undefined : rango.fechaDesde,
				fechaHasta: verTodo ? undefined : rango.fechaHasta
			});
		}
	} catch (err) {
		if (isDataError(err) && err.code === 'VALIDATION_ERROR') {
			error(404, 'Cliente no encontrado.');
		}
		error(500, isDataError(err) ? err.message : 'No se pudo cargar el detalle del cliente.');
	}

	if (!cliente) {
		error(404, 'Cliente no encontrado.');
	}

	const resumen = summarizeCitas(citas);

	return {
		cliente,
		citas,
		resumen,
		periodo: {
			verTodo,
			mes: rango.mes,
			mesActual,
			esMesActual: !verTodo && rango.mes === mesActual,
			label: verTodo ? 'Historial completo' : rango.label,
			key: verTodo ? 'historial-completo' : rango.mes,
			prevMes: rango.prevMes,
			nextMes: rango.nextMes
		},
		creado: url.searchParams.get('creado') === '1',
		actualizado: url.searchParams.get('actualizado') === '1'
	};
};

export const actions: Actions = {
	eliminar: async ({ params, platform }) => {
		try {
			const supabase = createSupabaseServerClient(platform);
			await softDeleteCliente(supabase, params.id);
		} catch (err) {
			return actionErrorResponse(err);
		}

		redirect(303, '/clientes?eliminado=1');
	}
};
