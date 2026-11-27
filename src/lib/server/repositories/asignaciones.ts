import type { Asignacion, AsignacionConRelaciones, PaginatedResult } from '../database.types';
import { DataError, mapPostgrestError, parseWithSchema } from '../errors';
import {
	asignacionCreateSchema,
	asignacionDevolverSchema,
	asignacionListParamsSchema,
	buildPaginationMeta,
	uuidSchema,
	type AsignacionCreateInput,
	type AsignacionDevolverInput,
	type AsignacionListParams
} from '../schemas';
import type { SupabaseServerClient } from '../supabase';

function todayBuenosAires(): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: 'America/Argentina/Buenos_Aires',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(new Date());
}

export async function listAsignaciones(
	supabase: SupabaseServerClient,
	rawParams: AsignacionListParams = {}
): Promise<PaginatedResult<AsignacionConRelaciones>> {
	const params = parseWithSchema(asignacionListParamsSchema, rawParams);
	const from = (params.page - 1) * params.pageSize;
	const to = from + params.pageSize - 1;

	let query = supabase
		.from('asignaciones')
		.select(
			`
			*,
			herramienta:herramientas(id, nombre, codigo_serie, categoria, estado),
			empleado:empleados(id, nombre, apellido, email, puesto, area)
		`,
			{ count: 'exact' }
		)
		.is('deleted_at', null);

	if (params.herramienta_id) {
		query = query.eq('herramienta_id', params.herramienta_id);
	}

	if (params.empleado_id) {
		query = query.eq('empleado_id', params.empleado_id);
	}

	if (params.soloActivas) {
		query = query.is('fecha_devolucion', null);
	}

	const { data, error, count } = await query
		.order('fecha_entrega', { ascending: false })
		.order('created_at', { ascending: false })
		.range(from, to);

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener el listado de asignaciones.');
	}

	return {
		items: (data ?? []) as unknown as AsignacionConRelaciones[],
		...buildPaginationMeta(count ?? 0, params.page, params.pageSize)
	};
}

export async function getAsignacionById(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<AsignacionConRelaciones | null> {
	const id = parseWithSchema(uuidSchema, rawId);

	const { data, error } = await supabase
		.from('asignaciones')
		.select(
			`
			*,
			herramienta:herramientas(id, nombre, codigo_serie, categoria, estado),
			empleado:empleados(id, nombre, apellido, email, puesto, area)
		`
		)
		.eq('id', id)
		.is('deleted_at', null)
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener la asignación.');
	}

	return (data as unknown as AsignacionConRelaciones) ?? null;
}

export async function asignarHerramienta(
	supabase: SupabaseServerClient,
	rawInput: AsignacionCreateInput
): Promise<Asignacion> {
	const input = parseWithSchema(asignacionCreateSchema, rawInput);

	const [herramientaRes, empleadoRes] = await Promise.all([
		supabase
			.from('herramientas')
			.select('id, estado')
			.eq('id', input.herramienta_id)
			.is('deleted_at', null)
			.maybeSingle(),
		supabase
			.from('empleados')
			.select('id, estado')
			.eq('id', input.empleado_id)
			.is('deleted_at', null)
			.maybeSingle()
	]);

	if (herramientaRes.error) {
		throw mapPostgrestError(herramientaRes.error, 'No se pudo verificar la herramienta.');
	}
	if (!herramientaRes.data) {
		throw new DataError('NOT_FOUND', 'La herramienta seleccionada no existe.', 404);
	}
	if (herramientaRes.data.estado !== 'disponible') {
		throw new DataError(
			'CONFLICT',
			`La herramienta no está disponible para asignar (estado actual: ${herramientaRes.data.estado}).`,
			409
		);
	}

	if (empleadoRes.error) {
		throw mapPostgrestError(empleadoRes.error, 'No se pudo verificar el empleado.');
	}
	if (!empleadoRes.data) {
		throw new DataError('NOT_FOUND', 'El empleado seleccionado no existe.', 404);
	}
	if (empleadoRes.data.estado === 'inactivo') {
		throw new DataError(
			'CONFLICT',
			'No se puede asignar una herramienta a un empleado inactivo.',
			409
		);
	}

	const { data: asignacion, error: insertError } = await supabase
		.from('asignaciones')
		.insert({
			herramienta_id: input.herramienta_id,
			empleado_id: input.empleado_id,
			fecha_entrega: input.fecha_entrega ?? todayBuenosAires(),
			observaciones: input.observaciones ?? null
		})
		.select('*')
		.single();

	if (insertError) {
		throw mapPostgrestError(insertError, 'No se pudo registrar la asignación.');
	}

	const { error: updateToolError } = await supabase
		.from('herramientas')
		.update({ estado: 'asignada' })
		.eq('id', input.herramienta_id)
		.is('deleted_at', null);

	if (updateToolError) {
		// Compensa marcando la asignación como borrada para mantener consistencia
		await supabase
			.from('asignaciones')
			.update({ deleted_at: new Date().toISOString() })
			.eq('id', asignacion.id);
		throw mapPostgrestError(updateToolError, 'No se pudo actualizar el estado de la herramienta.');
	}

	return asignacion;
}

export async function devolverHerramienta(
	supabase: SupabaseServerClient,
	rawAsignacionId: string,
	rawInput: AsignacionDevolverInput = {}
): Promise<Asignacion> {
	const id = parseWithSchema(uuidSchema, rawAsignacionId);
	const input = parseWithSchema(asignacionDevolverSchema, rawInput);

	const { data: existente, error: fetchError } = await supabase
		.from('asignaciones')
		.select('*')
		.eq('id', id)
		.is('deleted_at', null)
		.maybeSingle();

	if (fetchError) {
		throw mapPostgrestError(fetchError, 'No se pudo obtener la asignación.');
	}

	if (!existente) {
		throw new DataError('NOT_FOUND', 'La asignación solicitada no existe.', 404);
	}

	if (existente.fecha_devolucion !== null) {
		throw new DataError('CONFLICT', 'Esta asignación ya fue devuelta anteriormente.', 409);
	}

	const fechaDevolucion = input.fecha_devolucion ?? todayBuenosAires();
	if (fechaDevolucion < existente.fecha_entrega) {
		throw new DataError(
			'VALIDATION_ERROR',
			'La fecha de devolución no puede ser anterior a la fecha de entrega.',
			400,
			{
				fecha_devolucion: ['La fecha de devolución no puede ser anterior a la fecha de entrega.']
			}
		);
	}

	const updatePayload: { fecha_devolucion: string; observaciones?: string | null } = {
		fecha_devolucion: fechaDevolucion
	};
	if (input.observaciones !== undefined) {
		updatePayload.observaciones = input.observaciones;
	}

	const { data: actualizada, error: updateError } = await supabase
		.from('asignaciones')
		.update(updatePayload)
		.eq('id', id)
		.is('deleted_at', null)
		.select('*')
		.single();

	if (updateError) {
		throw mapPostgrestError(updateError, 'No se pudo registrar la devolución.');
	}

	const { error: toolError } = await supabase
		.from('herramientas')
		.update({ estado: 'disponible' })
		.eq('id', existente.herramienta_id)
		.is('deleted_at', null);

	if (toolError) {
		throw mapPostgrestError(
			toolError,
			'La devolución se registró pero no se pudo marcar la herramienta como disponible.'
		);
	}

	return actualizada;
}

export async function softDeleteAsignacion(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<void> {
	const id = parseWithSchema(uuidSchema, rawId);

	const { data: existente, error: fetchError } = await supabase
		.from('asignaciones')
		.select('id, herramienta_id, fecha_devolucion')
		.eq('id', id)
		.is('deleted_at', null)
		.maybeSingle();

	if (fetchError) {
		throw mapPostgrestError(fetchError, 'No se pudo obtener la asignación.');
	}

	if (!existente) {
		throw new DataError('NOT_FOUND', 'La asignación solicitada no existe.', 404);
	}

	const { error: deleteError } = await supabase
		.from('asignaciones')
		.update({ deleted_at: new Date().toISOString() })
		.eq('id', id)
		.is('deleted_at', null);

	if (deleteError) {
		throw mapPostgrestError(deleteError, 'No se pudo dar de baja la asignación.');
	}

	if (existente.fecha_devolucion === null) {
		await supabase
			.from('herramientas')
			.update({ estado: 'disponible' })
			.eq('id', existente.herramienta_id)
			.is('deleted_at', null);
	}
}
