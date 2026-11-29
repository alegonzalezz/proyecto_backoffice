import { error, redirect } from '@sveltejs/kit';
import type { EstadoProveedor } from '#lib/server/database.types.ts';
import { isDataError } from '#lib/server/errors.ts';
import { actionErrorResponse, getFormString } from '#lib/server/form.ts';
import { getProveedorById, updateProveedor } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform }) => {
	let proveedor;
	try {
		const supabase = createSupabaseServerClient(platform);
		proveedor = await getProveedorById(supabase, params.id);
	} catch (err) {
		if (isDataError(err) && err.code === 'VALIDATION_ERROR') {
			error(404, 'Proveedor no encontrado.');
		}
		error(500, isDataError(err) ? err.message : 'No se pudo cargar el proveedor.');
	}

	if (!proveedor) {
		error(404, 'Proveedor no encontrado.');
	}

	return { proveedor };
};

export const actions: Actions = {
	default: async ({ request, params, platform }) => {
		const formData = await request.formData();
		const envioEnElDia = formData.get('envio_en_el_dia') === 'on';
		const retiroEnLocal = formData.get('retiro_en_local') === 'on';

		const values = {
			razon_social: getFormString(formData, 'razon_social'),
			cuit: getFormString(formData, 'cuit'),
			rubro: getFormString(formData, 'rubro'),
			que_vende: getFormString(formData, 'que_vende'),
			zona: getFormString(formData, 'zona'),
			direccion: getFormString(formData, 'direccion'),
			horario_atencion: getFormString(formData, 'horario_atencion'),
			contacto: getFormString(formData, 'contacto'),
			telefono: getFormString(formData, 'telefono'),
			email: getFormString(formData, 'email'),
			cbu_cvu: getFormString(formData, 'cbu_cvu'),
			alias_pago: getFormString(formData, 'alias_pago'),
			envio_en_el_dia: envioEnElDia ? '1' : '0',
			retiro_en_local: retiroEnLocal ? '1' : '0',
			condicion_pago: getFormString(formData, 'condicion_pago'),
			notas: getFormString(formData, 'notas'),
			estado: getFormString(formData, 'estado') || 'activo'
		};

		try {
			const supabase = createSupabaseServerClient(platform);
			await updateProveedor(supabase, params.id, {
				razon_social: values.razon_social,
				cuit: values.cuit,
				rubro: values.rubro,
				que_vende: values.que_vende,
				zona: values.zona,
				direccion: values.direccion,
				horario_atencion: values.horario_atencion,
				contacto: values.contacto,
				telefono: values.telefono,
				email: values.email,
				cbu_cvu: values.cbu_cvu,
				alias_pago: values.alias_pago,
				envio_en_el_dia: envioEnElDia,
				retiro_en_local: retiroEnLocal,
				condicion_pago: values.condicion_pago,
				notas: values.notas,
				estado: values.estado as EstadoProveedor
			});
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/proveedores/${params.id}?actualizado=1`);
	}
};
