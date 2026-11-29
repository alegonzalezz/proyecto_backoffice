import { error, redirect } from '@sveltejs/kit';
import { isDataError } from '#lib/server/errors.ts';
import { actionErrorResponse } from '#lib/server/form.ts';
import { getProveedorById, softDeleteProveedor } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform, url }) => {
	let proveedor;
	try {
		const supabase = createSupabaseServerClient(platform);
		proveedor = await getProveedorById(supabase, params.id);
	} catch (err) {
		if (isDataError(err) && err.code === 'VALIDATION_ERROR') {
			error(404, 'Proveedor no encontrado.');
		}
		error(500, isDataError(err) ? err.message : 'No se pudo cargar el detalle del proveedor.');
	}

	if (!proveedor) {
		error(404, 'Proveedor no encontrado.');
	}

	return {
		proveedor,
		creado: url.searchParams.get('creado') === '1',
		actualizado: url.searchParams.get('actualizado') === '1'
	};
};

export const actions: Actions = {
	eliminar: async ({ params, platform }) => {
		try {
			const supabase = createSupabaseServerClient(platform);
			await softDeleteProveedor(supabase, params.id);
		} catch (err) {
			return actionErrorResponse(err);
		}

		redirect(303, '/proveedores?eliminado=1');
	}
};
