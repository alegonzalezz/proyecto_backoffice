import { error, redirect } from '@sveltejs/kit';
import { isDataError } from '#lib/server/errors.ts';
import { actionErrorResponse, getFormString, getOptionalFormString } from '#lib/server/form.ts';
import {
	asignarHerramienta,
	devolverHerramienta,
	getHerramientaConHistorial,
	listEmpleados,
	softDeleteHerramienta
} from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform, url }) => {
	let detalle;
	let empleadosDisponibles: Array<{
		id: string;
		nombre: string;
		apellido: string;
		area: string;
		estado: string;
	}> = [];

	try {
		const supabase = createSupabaseServerClient(platform);
		detalle = await getHerramientaConHistorial(supabase, params.id);

		if (detalle && detalle.herramienta.estado === 'disponible') {
			const empleadosRes = await listEmpleados(supabase, { page: 1, pageSize: 50 });
			empleadosDisponibles = empleadosRes.items
				.filter((e) => e.estado !== 'inactivo')
				.map((e) => ({
					id: e.id,
					nombre: e.nombre,
					apellido: e.apellido,
					area: e.area,
					estado: e.estado
				}));
		}
	} catch (err) {
		if (isDataError(err) && err.code === 'VALIDATION_ERROR') {
			error(404, 'Herramienta no encontrada.');
		}
		error(500, isDataError(err) ? err.message : 'No se pudo cargar el detalle de la herramienta.');
	}

	if (!detalle) {
		error(404, 'Herramienta no encontrada.');
	}

	return {
		...detalle,
		empleadosDisponibles,
		creado: url.searchParams.get('creado') === '1',
		actualizado: url.searchParams.get('actualizado') === '1',
		asignada: url.searchParams.get('asignada') === '1',
		devuelta: url.searchParams.get('devuelta') === '1'
	};
};

export const actions: Actions = {
	asignar: async ({ request, params, platform }) => {
		const formData = await request.formData();
		const values = {
			empleado_id: getFormString(formData, 'empleado_id'),
			fecha_entrega: getFormString(formData, 'fecha_entrega'),
			observaciones: getFormString(formData, 'observaciones')
		};

		try {
			const supabase = createSupabaseServerClient(platform);
			await asignarHerramienta(supabase, {
				herramienta_id: params.id,
				empleado_id: values.empleado_id,
				fecha_entrega: values.fecha_entrega || undefined,
				observaciones: values.observaciones || undefined
			});
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/herramientas/${params.id}?asignada=1`);
	},

	devolver: async ({ request, params, platform }) => {
		const formData = await request.formData();
		const asignacionId = getFormString(formData, 'asignacion_id');
		const values = {
			fecha_devolucion: getFormString(formData, 'fecha_devolucion'),
			observaciones: getFormString(formData, 'observaciones')
		};

		try {
			const supabase = createSupabaseServerClient(platform);
			await devolverHerramienta(supabase, asignacionId, {
				fecha_devolucion: getOptionalFormString(formData, 'fecha_devolucion'),
				observaciones: getOptionalFormString(formData, 'observaciones')
			});
		} catch (err) {
			return actionErrorResponse(err, values);
		}

		redirect(303, `/herramientas/${params.id}?devuelta=1`);
	},

	eliminar: async ({ params, platform }) => {
		try {
			const supabase = createSupabaseServerClient(platform);
			await softDeleteHerramienta(supabase, params.id);
		} catch (err) {
			return actionErrorResponse(err);
		}

		redirect(303, '/herramientas?eliminado=1');
	}
};
