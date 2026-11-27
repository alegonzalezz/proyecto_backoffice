import { redirect } from '@sveltejs/kit';
import type { EstadoHerramienta } from '#lib/server/database.types.ts';
import { actionErrorResponse, getFormString } from '#lib/server/form.ts';
import { createHerramienta } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, platform }) => {
		const formData = await request.formData();
		const estadoRaw = getFormString(formData, 'estado') || 'disponible';
		const values = {
			nombre: getFormString(formData, 'nombre'),
			codigo_serie: getFormString(formData, 'codigo_serie'),
			categoria: getFormString(formData, 'categoria'),
			estado: estadoRaw === 'asignada' ? 'disponible' : estadoRaw
		};

		let creadoId: string;
		try {
			const supabase = createSupabaseServerClient(platform);
			const creado = await createHerramienta(supabase, {
				...values,
				estado: values.estado as EstadoHerramienta
			});
			creadoId = creado.id;
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/herramientas/${creadoId}?creado=1`);
	}
};
