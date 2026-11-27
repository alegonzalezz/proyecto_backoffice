import { error, redirect } from '@sveltejs/kit';
import { isDataError } from '#lib/server/errors.ts';
import { actionErrorResponse, getFormString, getOptionalFormString } from '#lib/server/form.ts';
import {
	devolverHerramienta,
	getEmpleadoConHerramientas,
	softDeleteEmpleado
} from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform, url }) => {
	let detalle;
	try {
		const supabase = createSupabaseServerClient(platform);
		detalle = await getEmpleadoConHerramientas(supabase, params.id);
	} catch (err) {
		if (isDataError(err) && err.code === 'VALIDATION_ERROR') {
			error(404, 'Empleado no encontrado.');
		}
		error(500, isDataError(err) ? err.message : 'No se pudo cargar el detalle del empleado.');
	}

	if (!detalle) {
		error(404, 'Empleado no encontrado.');
	}

	return {
		...detalle,
		creado: url.searchParams.get('creado') === '1',
		actualizado: url.searchParams.get('actualizado') === '1',
		devuelta: url.searchParams.get('devuelta') === '1'
	};
};

export const actions: Actions = {
	eliminar: async ({ params, platform }) => {
		try {
			const supabase = createSupabaseServerClient(platform);
			await softDeleteEmpleado(supabase, params.id);
		} catch (err) {
			return actionErrorResponse(err);
		}

		redirect(303, '/empleados?eliminado=1');
	},

	devolver: async ({ request, params, platform }) => {
		const formData = await request.formData();
		const asignacionId = getFormString(formData, 'asignacion_id');
		const fechaDevolucion = getOptionalFormString(formData, 'fecha_devolucion');
		const observaciones = getOptionalFormString(formData, 'observaciones');

		try {
			const supabase = createSupabaseServerClient(platform);
			await devolverHerramienta(supabase, asignacionId, {
				fecha_devolucion: fechaDevolucion,
				observaciones
			});
		} catch (err) {
			return actionErrorResponse(err);
		}

		redirect(303, `/empleados/${params.id}?devuelta=1`);
	}
};
