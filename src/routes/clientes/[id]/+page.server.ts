import { error, redirect } from '@sveltejs/kit';
import { isDataError } from '#lib/server/errors.ts';
import { actionErrorResponse } from '#lib/server/form.ts';
import { getClienteById, softDeleteCliente } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform, url }) => {
	let cliente;
	try {
		const supabase = createSupabaseServerClient(platform);
		cliente = await getClienteById(supabase, params.id);
	} catch (err) {
		if (isDataError(err) && err.code === 'VALIDATION_ERROR') {
			error(404, 'Cliente no encontrado.');
		}
		error(500, isDataError(err) ? err.message : 'No se pudo cargar el detalle del cliente.');
	}

	if (!cliente) {
		error(404, 'Cliente no encontrado.');
	}

	return {
		cliente,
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
