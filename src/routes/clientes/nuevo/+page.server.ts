import { redirect } from '@sveltejs/kit';
import type { EstadoCliente } from '#lib/server/database.types.ts';
import { actionErrorResponse, getFormString } from '#lib/server/form.ts';
import { createCliente } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, platform }) => {
		const formData = await request.formData();
		const values = {
			razon_social: getFormString(formData, 'razon_social'),
			cuit: getFormString(formData, 'cuit'),
			contacto: getFormString(formData, 'contacto'),
			email: getFormString(formData, 'email'),
			telefono: getFormString(formData, 'telefono'),
			direccion: getFormString(formData, 'direccion'),
			horas_semanales: getFormString(formData, 'horas_semanales') || '0',
			estado: getFormString(formData, 'estado') || 'activo'
		};

		let creadoId: string;
		try {
			const supabase = createSupabaseServerClient(platform);
			const creado = await createCliente(supabase, {
				...values,
				estado: values.estado as EstadoCliente
			});
			creadoId = creado.id;
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/clientes/${creadoId}?creado=1`);
	}
};
