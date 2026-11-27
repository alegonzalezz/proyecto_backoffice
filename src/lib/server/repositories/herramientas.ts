import type { AsignacionConRelaciones, Herramienta, PaginatedResult } from '../database.types';
import { DataError, mapPostgrestError, parseWithSchema } from '../errors';
import {
	buildPaginationMeta,
	herramientaCreateSchema,
	herramientaListParamsSchema,
	herramientaUpdateSchema,
	sanitizeSearchTerm,
	uuidSchema,
	type HerramientaCreateInput,
	type HerramientaListParams,
	type HerramientaUpdateInput
} from '../schemas';
import type { SupabaseServerClient } from '../supabase';

export async function listHerramientas(
	supabase: SupabaseServerClient,
	rawParams: HerramientaListParams = {}
): Promise<PaginatedResult<Herramienta>> {
	const params = parseWithSchema(herramientaListParamsSchema, rawParams);
	const from = (params.page - 1) * params.pageSize;
	const to = from + params.pageSize - 1;

	let query = supabase.from('herramientas').select('*', { count: 'exact' }).is('deleted_at', null);

	if (params.estado) {
		query = query.eq('estado', params.estado);
	}

	if (params.categoria) {
		query = query.eq('categoria', params.categoria);
	}

	if (params.q) {
		const term = sanitizeSearchTerm(params.q);
		if (term.length > 0) {
			const pattern = `%${term}%`;
			query = query.or(
				`nombre.ilike.${pattern},codigo_serie.ilike.${pattern},categoria.ilike.${pattern}`
			);
		}
	}

	const { data, error, count } = await query
		.order('nombre', { ascending: true })
		.order('codigo_serie', { ascending: true })
		.range(from, to);

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener el listado de herramientas.');
	}

	return {
		items: data ?? [],
		...buildPaginationMeta(count ?? 0, params.page, params.pageSize)
	};
}

export async function getHerramientaById(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<Herramienta | null> {
	const id = parseWithSchema(uuidSchema, rawId);

	const { data, error } = await supabase
		.from('herramientas')
		.select('*')
		.eq('id', id)
		.is('deleted_at', null)
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener la herramienta.');
	}

	return data;
}

export async function getHerramientaConHistorial(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<{
	herramienta: Herramienta;
	asignacionActiva: AsignacionConRelaciones | null;
	historial: AsignacionConRelaciones[];
} | null> {
	const herramienta = await getHerramientaById(supabase, rawId);
	if (!herramienta) return null;

	const { data, error } = await supabase
		.from('asignaciones')
		.select(
			`
			*,
			herramienta:herramientas(id, nombre, codigo_serie, categoria, estado),
			empleado:empleados(id, nombre, apellido, email, puesto, area)
		`
		)
		.eq('herramienta_id', herramienta.id)
		.is('deleted_at', null)
		.order('fecha_entrega', { ascending: false })
		.order('created_at', { ascending: false });

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener el historial de la herramienta.');
	}

	const historial = (data ?? []) as unknown as AsignacionConRelaciones[];
	const asignacionActiva = historial.find((a) => a.fecha_devolucion === null) ?? null;

	return {
		herramienta,
		asignacionActiva,
		historial
	};
}

export async function createHerramienta(
	supabase: SupabaseServerClient,
	rawInput: HerramientaCreateInput
): Promise<Herramienta> {
	const input = parseWithSchema(herramientaCreateSchema, rawInput);

	const { data, error } = await supabase.from('herramientas').insert(input).select('*').single();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo crear la herramienta.');
	}

	return data;
}

export async function updateHerramienta(
	supabase: SupabaseServerClient,
	rawId: string,
	rawInput: HerramientaUpdateInput
): Promise<Herramienta> {
	const id = parseWithSchema(uuidSchema, rawId);
	const input = parseWithSchema(herramientaUpdateSchema, rawInput);

	const { data, error } = await supabase
		.from('herramientas')
		.update(input)
		.eq('id', id)
		.is('deleted_at', null)
		.select('*')
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo actualizar la herramienta.');
	}

	if (!data) {
		throw new DataError('NOT_FOUND', 'La herramienta solicitada no existe.', 404);
	}

	return data;
}

export async function softDeleteHerramienta(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<void> {
	const id = parseWithSchema(uuidSchema, rawId);

	const { count: activaCount, error: checkError } = await supabase
		.from('asignaciones')
		.select('id', { count: 'exact', head: true })
		.eq('herramienta_id', id)
		.is('fecha_devolucion', null)
		.is('deleted_at', null);

	if (checkError) {
		throw mapPostgrestError(checkError, 'No se pudo verificar el estado de la herramienta.');
	}

	if ((activaCount ?? 0) > 0) {
		throw new DataError(
			'CONFLICT',
			'No se puede dar de baja la herramienta porque está asignada. Registre la devolución primero.',
			409
		);
	}

	const { data, error } = await supabase
		.from('herramientas')
		.update({ deleted_at: new Date().toISOString() })
		.eq('id', id)
		.is('deleted_at', null)
		.select('id')
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo dar de baja la herramienta.');
	}

	if (!data) {
		throw new DataError('NOT_FOUND', 'La herramienta solicitada no existe.', 404);
	}
}
