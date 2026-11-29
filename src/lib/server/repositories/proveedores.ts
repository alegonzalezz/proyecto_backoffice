import type { PaginatedResult, Proveedor } from '../database.types';
import { DataError, mapPostgrestError, parseWithSchema } from '../errors';
import {
	buildPaginationMeta,
	proveedorCreateSchema,
	proveedorListParamsSchema,
	proveedorUpdateSchema,
	sanitizeSearchTerm,
	uuidSchema,
	type ProveedorCreateInput,
	type ProveedorListParams,
	type ProveedorUpdateInput
} from '../schemas';
import type { SupabaseServerClient } from '../supabase';

export async function listProveedores(
	supabase: SupabaseServerClient,
	rawParams: ProveedorListParams = {}
): Promise<PaginatedResult<Proveedor>> {
	const params = parseWithSchema(proveedorListParamsSchema, rawParams);
	const from = (params.page - 1) * params.pageSize;
	const to = from + params.pageSize - 1;

	let query = supabase.from('proveedores').select('*', { count: 'exact' }).is('deleted_at', null);

	if (params.estado) {
		query = query.eq('estado', params.estado);
	}

	if (params.rubro) {
		query = query.eq('rubro', params.rubro);
	}

	if (params.envioEnElDia === true) {
		query = query.eq('envio_en_el_dia', true);
	}

	if (params.q) {
		const term = sanitizeSearchTerm(params.q);
		if (term.length > 0) {
			const pattern = `%${term}%`;
			query = query.or(
				`razon_social.ilike.${pattern},que_vende.ilike.${pattern},rubro.ilike.${pattern},zona.ilike.${pattern},contacto.ilike.${pattern},cuit.ilike.${pattern}`
			);
		}
	}

	const { data, error, count } = await query
		.order('envio_en_el_dia', { ascending: false })
		.order('razon_social', { ascending: true })
		.range(from, to);

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener el listado de proveedores.');
	}

	return {
		items: data ?? [],
		...buildPaginationMeta(count ?? 0, params.page, params.pageSize)
	};
}

export async function listProveedoresRubros(supabase: SupabaseServerClient): Promise<string[]> {
	const { data, error } = await supabase
		.from('proveedores')
		.select('rubro')
		.is('deleted_at', null)
		.order('rubro', { ascending: true });

	if (error) {
		return [];
	}

	return [...new Set((data ?? []).map((r) => r.rubro).filter(Boolean))];
}

export async function getProveedorById(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<Proveedor | null> {
	const id = parseWithSchema(uuidSchema, rawId);

	const { data, error } = await supabase
		.from('proveedores')
		.select('*')
		.eq('id', id)
		.is('deleted_at', null)
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener el proveedor.');
	}

	return data;
}

export async function createProveedor(
	supabase: SupabaseServerClient,
	rawInput: ProveedorCreateInput
): Promise<Proveedor> {
	const input = parseWithSchema(proveedorCreateSchema, rawInput);

	const { data, error } = await supabase.from('proveedores').insert(input).select('*').single();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo crear el proveedor.');
	}

	return data;
}

export async function updateProveedor(
	supabase: SupabaseServerClient,
	rawId: string,
	rawInput: ProveedorUpdateInput
): Promise<Proveedor> {
	const id = parseWithSchema(uuidSchema, rawId);
	const input = parseWithSchema(proveedorUpdateSchema, rawInput);

	const { data, error } = await supabase
		.from('proveedores')
		.update(input)
		.eq('id', id)
		.is('deleted_at', null)
		.select('*')
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo actualizar el proveedor.');
	}

	if (!data) {
		throw new DataError('NOT_FOUND', 'El proveedor solicitado no existe.', 404);
	}

	return data;
}

export async function softDeleteProveedor(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<void> {
	const id = parseWithSchema(uuidSchema, rawId);

	const { data, error } = await supabase
		.from('proveedores')
		.update({ deleted_at: new Date().toISOString() })
		.eq('id', id)
		.is('deleted_at', null)
		.select('id')
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo dar de baja al proveedor.');
	}

	if (!data) {
		throw new DataError('NOT_FOUND', 'El proveedor solicitado no existe.', 404);
	}
}
