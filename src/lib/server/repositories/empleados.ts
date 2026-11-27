import type { AsignacionConRelaciones, Empleado, PaginatedResult } from '../database.types';
import { DataError, mapPostgrestError, parseWithSchema } from '../errors';
import {
	buildPaginationMeta,
	empleadoCreateSchema,
	empleadoListParamsSchema,
	empleadoUpdateSchema,
	sanitizeSearchTerm,
	uuidSchema,
	type EmpleadoCreateInput,
	type EmpleadoListParams,
	type EmpleadoUpdateInput
} from '../schemas';
import type { SupabaseServerClient } from '../supabase';

export async function listEmpleados(
	supabase: SupabaseServerClient,
	rawParams: EmpleadoListParams = {}
): Promise<PaginatedResult<Empleado>> {
	const params = parseWithSchema(empleadoListParamsSchema, rawParams);
	const from = (params.page - 1) * params.pageSize;
	const to = from + params.pageSize - 1;

	let query = supabase.from('empleados').select('*', { count: 'exact' }).is('deleted_at', null);

	if (params.estado) {
		query = query.eq('estado', params.estado);
	}

	if (params.area) {
		query = query.eq('area', params.area);
	}

	if (params.q) {
		const term = sanitizeSearchTerm(params.q);
		if (term.length > 0) {
			const pattern = `%${term}%`;
			query = query.or(
				`nombre.ilike.${pattern},apellido.ilike.${pattern},email.ilike.${pattern},puesto.ilike.${pattern},area.ilike.${pattern}`
			);
		}
	}

	const { data, error, count } = await query
		.order('apellido', { ascending: true })
		.order('nombre', { ascending: true })
		.range(from, to);

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener el listado de empleados.');
	}

	return {
		items: data ?? [],
		...buildPaginationMeta(count ?? 0, params.page, params.pageSize)
	};
}

export async function getEmpleadoById(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<Empleado | null> {
	const id = parseWithSchema(uuidSchema, rawId);

	const { data, error } = await supabase
		.from('empleados')
		.select('*')
		.eq('id', id)
		.is('deleted_at', null)
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener el empleado.');
	}

	return data;
}

export async function getEmpleadoConHerramientas(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<{
	empleado: Empleado;
	asignacionesActivas: AsignacionConRelaciones[];
	historialAsignaciones: AsignacionConRelaciones[];
} | null> {
	const empleado = await getEmpleadoById(supabase, rawId);
	if (!empleado) return null;

	const { data, error } = await supabase
		.from('asignaciones')
		.select(
			`
			*,
			herramienta:herramientas(id, nombre, codigo_serie, categoria, estado),
			empleado:empleados(id, nombre, apellido, email, puesto, area)
		`
		)
		.eq('empleado_id', empleado.id)
		.is('deleted_at', null)
		.order('fecha_entrega', { ascending: false })
		.order('created_at', { ascending: false });

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener las herramientas asignadas al empleado.');
	}

	const todas = (data ?? []) as unknown as AsignacionConRelaciones[];
	const asignacionesActivas = todas.filter((a) => a.fecha_devolucion === null);
	const historialAsignaciones = todas.filter((a) => a.fecha_devolucion !== null);

	return {
		empleado,
		asignacionesActivas,
		historialAsignaciones
	};
}

export async function createEmpleado(
	supabase: SupabaseServerClient,
	rawInput: EmpleadoCreateInput
): Promise<Empleado> {
	const input = parseWithSchema(empleadoCreateSchema, rawInput);

	const { data, error } = await supabase.from('empleados').insert(input).select('*').single();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo crear el empleado.');
	}

	return data;
}

export async function updateEmpleado(
	supabase: SupabaseServerClient,
	rawId: string,
	rawInput: EmpleadoUpdateInput
): Promise<Empleado> {
	const id = parseWithSchema(uuidSchema, rawId);
	const input = parseWithSchema(empleadoUpdateSchema, rawInput);

	const { data, error } = await supabase
		.from('empleados')
		.update(input)
		.eq('id', id)
		.is('deleted_at', null)
		.select('*')
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo actualizar el empleado.');
	}

	if (!data) {
		throw new DataError('NOT_FOUND', 'El empleado solicitado no existe.', 404);
	}

	return data;
}

export async function softDeleteEmpleado(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<void> {
	const id = parseWithSchema(uuidSchema, rawId);

	const { count: activasCount, error: checkError } = await supabase
		.from('asignaciones')
		.select('id', { count: 'exact', head: true })
		.eq('empleado_id', id)
		.is('fecha_devolucion', null)
		.is('deleted_at', null);

	if (checkError) {
		throw mapPostgrestError(checkError, 'No se pudo verificar las asignaciones del empleado.');
	}

	if ((activasCount ?? 0) > 0) {
		throw new DataError(
			'CONFLICT',
			'No se puede dar de baja al empleado porque tiene herramientas asignadas sin devolver.',
			409
		);
	}

	const { data, error } = await supabase
		.from('empleados')
		.update({ deleted_at: new Date().toISOString() })
		.eq('id', id)
		.is('deleted_at', null)
		.select('id')
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo dar de baja al empleado.');
	}

	if (!data) {
		throw new DataError('NOT_FOUND', 'El empleado solicitado no existe.', 404);
	}
}
