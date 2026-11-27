import { error, redirect } from '@sveltejs/kit';
import type { EstadoCliente } from '#lib/server/database.types.ts';
import { isDataError } from '#lib/server/errors.ts';
import { actionErrorResponse, getFormString } from '#lib/server/form.ts';
import { getClienteById, updateCliente } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform }) => {
	let cliente;
	try {
		const supabase = createSupabaseServerClient(platform);
		cliente = await getClienteById(supabase, params.id);
	} catch (err) {
		if (isDataError(err) && err.code === 'VALIDATION_ERROR') {
			error(404, 'Cliente no encontrado.');
		}
		error(500, isDataError(err) ? err.message : 'No se pudo cargar el cliente.');
	}

	if (!cliente) {
		error(404, 'Cliente no encontrado.');
	}

	return { cliente };
};

export const actions: Actions = {
	default: async ({ request, params, platform }) => {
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

		try {
			const supabase = createSupabaseServerClient(platform);
			await updateCliente(supabase, params.id, {
				...values,
				estado: values.estado as EstadoCliente
			});
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/clientes/${params.id}?actualizado=1`);
	}
};
