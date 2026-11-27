import { redirect } from '@sveltejs/kit';
import type { EstadoEmpleado } from '#lib/server/database.types.ts';
import { actionErrorResponse, getFormString } from '#lib/server/form.ts';
import { createEmpleado } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, platform }) => {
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

		let creadoId: string;
		try {
			const supabase = createSupabaseServerClient(platform);
			const creado = await createEmpleado(supabase, {
				...values,
				estado: values.estado as EstadoEmpleado
			});
			creadoId = creado.id;
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/empleados/${creadoId}?creado=1`);
	}
};
