import { error, redirect } from '@sveltejs/kit';
import { getWeekStartMonday } from '#lib/calendar.ts';
import type { EstadoCita } from '#lib/server/database.types.ts';
import { isDataError } from '#lib/server/errors.ts';
import { actionErrorResponse, getFormString } from '#lib/server/form.ts';
import { cambiarEstadoCita, getCitaById, softDeleteCita } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform, url }) => {
	let cita;
	try {
		const supabase = createSupabaseServerClient(platform);
		cita = await getCitaById(supabase, params.id);
	} catch (err) {
		if (isDataError(err) && err.code === 'VALIDATION_ERROR') {
			error(404, 'Cita no encontrada.');
		}
		error(500, isDataError(err) ? err.message : 'No se pudo cargar el detalle de la cita.');
	}

	if (!cita) {
		error(404, 'Cita no encontrada.');
	}

	return {
		cita,
		lunesSemana: getWeekStartMonday(cita.fecha),
		actualizada: url.searchParams.get('actualizada') === '1',
		estadoActualizado: url.searchParams.get('estado') === '1'
	};
};

export const actions: Actions = {
	cambiarEstado: async ({ request, params, platform }) => {
		const formData = await request.formData();
		const values = {
			estado: getFormString(formData, 'estado'),
			comentario_estado: getFormString(formData, 'comentario_estado'),
			observaciones: getFormString(formData, 'observaciones')
		};

		try {
			const supabase = createSupabaseServerClient(platform);
			await cambiarEstadoCita(supabase, params.id, {
				estado: values.estado as EstadoCita,
				comentario_estado: values.comentario_estado,
				observaciones: values.observaciones
			});
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/citas/${params.id}?estado=1`);
	},

	eliminar: async ({ params, platform }) => {
		let lunesSemana = '';
		try {
			const supabase = createSupabaseServerClient(platform);
			const cita = await getCitaById(supabase, params.id);
			if (cita) {
				lunesSemana = getWeekStartMonday(cita.fecha);
			}
			await softDeleteCita(supabase, params.id);
		} catch (err) {
			return actionErrorResponse(err);
		}

		const qs = lunesSemana
			? `semana=${encodeURIComponent(lunesSemana)}&eliminada=1`
			: 'eliminada=1';
		redirect(303, `/citas?${qs}`);
	}
};
