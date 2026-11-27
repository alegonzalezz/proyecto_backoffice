import { error, redirect } from '@sveltejs/kit';
import type { EstadoHerramienta } from '#lib/server/database.types.ts';
import { isDataError } from '#lib/server/errors.ts';
import { actionErrorResponse, getFormString } from '#lib/server/form.ts';
import { getHerramientaById, updateHerramienta } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform }) => {
	let herramienta;
	try {
		const supabase = createSupabaseServerClient(platform);
		herramienta = await getHerramientaById(supabase, params.id);
	} catch (err) {
		if (isDataError(err) && err.code === 'VALIDATION_ERROR') {
			error(404, 'Herramienta no encontrada.');
		}
		error(500, isDataError(err) ? err.message : 'No se pudo cargar la herramienta.');
	}

	if (!herramienta) {
		error(404, 'Herramienta no encontrada.');
	}

	return { herramienta };
};

export const actions: Actions = {
	default: async ({ request, params, platform }) => {
		const formData = await request.formData();
		const values = {
			nombre: getFormString(formData, 'nombre'),
			codigo_serie: getFormString(formData, 'codigo_serie'),
			categoria: getFormString(formData, 'categoria'),
			estado: getFormString(formData, 'estado')
		};

		try {
			const supabase = createSupabaseServerClient(platform);
			const actual = await getHerramientaById(supabase, params.id);
			if (!actual) {
				error(404, 'Herramienta no encontrada.');
			}

			// Si está asignada, el estado solo cambia mediante devolución
			const estadoFinal: EstadoHerramienta =
				actual.estado === 'asignada'
					? 'asignada'
					: ((values.estado === 'asignada' ? actual.estado : values.estado) as EstadoHerramienta);

			await updateHerramienta(supabase, params.id, {
				nombre: values.nombre,
				codigo_serie: values.codigo_serie,
				categoria: values.categoria,
				estado: estadoFinal
			});
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/herramientas/${params.id}?actualizado=1`);
	}
};
