import { error, redirect } from '@sveltejs/kit';
import type { EstadoEmpleado } from '#lib/server/database.types.ts';
import { isDataError } from '#lib/server/errors.ts';
import { actionErrorResponse, getFormString } from '#lib/server/form.ts';
import { getEmpleadoById, updateEmpleado } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform }) => {
	let empleado;
	try {
		const supabase = createSupabaseServerClient(platform);
		empleado = await getEmpleadoById(supabase, params.id);
	} catch (err) {
		if (isDataError(err) && err.code === 'VALIDATION_ERROR') {
			error(404, 'Empleado no encontrado.');
		}
		error(500, isDataError(err) ? err.message : 'No se pudo cargar el empleado.');
	}

	if (!empleado) {
		error(404, 'Empleado no encontrado.');
	}

	return { empleado };
};

export const actions: Actions = {
	default: async ({ request, params, platform }) => {
		const formData = await request.formData();
		const values = {
			nombre: getFormString(formData, 'nombre'),
			apellido: getFormString(formData, 'apellido'),
			email: getFormString(formData, 'email'),
			puesto: getFormString(formData, 'puesto'),
			area: getFormString(formData, 'area'),
			fecha_ingreso: getFormString(formData, 'fecha_ingreso'),
			salario: getFormString(formData, 'salario') || '0',
			estado: getFormString(formData, 'estado') || 'activo'
		};

		try {
			const supabase = createSupabaseServerClient(platform);
			await updateEmpleado(supabase, params.id, {
				...values,
				estado: values.estado as EstadoEmpleado
			});
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/empleados/${params.id}?actualizado=1`);
	}
};
