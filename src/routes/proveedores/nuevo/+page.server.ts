import { redirect } from '@sveltejs/kit';
import type { EstadoProveedor } from '#lib/server/database.types.ts';
import { actionErrorResponse, getFormString } from '#lib/server/form.ts';
import { createProveedor } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, platform }) => {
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

		let creadoId: string;
		try {
			const supabase = createSupabaseServerClient(platform);
			const creado = await createProveedor(supabase, {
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
			creadoId = creado.id;
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/proveedores/${creadoId}?creado=1`);
	}
};
