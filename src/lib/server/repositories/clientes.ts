import type { Cliente, PaginatedResult } from '../database.types';
import { DataError, mapPostgrestError, parseWithSchema } from '../errors';
import {
	buildPaginationMeta,
	clienteCreateSchema,
	clienteListParamsSchema,
	clienteUpdateSchema,
	sanitizeSearchTerm,
	uuidSchema,
	type ClienteCreateInput,
	type ClienteListParams,
	type ClienteUpdateInput
} from '../schemas';
import type { SupabaseServerClient } from '../supabase';

export async function listClientes(
	supabase: SupabaseServerClient,
	rawParams: ClienteListParams = {}
): Promise<PaginatedResult<Cliente>> {
	const params = parseWithSchema(clienteListParamsSchema, rawParams);
	const from = (params.page - 1) * params.pageSize;
	const to = from + params.pageSize - 1;

	let query = supabase.from('clientes').select('*', { count: 'exact' }).is('deleted_at', null);

	if (params.estado) {
		query = query.eq('estado', params.estado);
	}

	if (params.q) {
		const term = sanitizeSearchTerm(params.q);
		if (term.length > 0) {
			const pattern = `%${term}%`;
			query = query.or(
				`razon_social.ilike.${pattern},cuit.ilike.${pattern},contacto.ilike.${pattern},email.ilike.${pattern}`
			);
		}
	}

	const { data, error, count } = await query
		.order('razon_social', { ascending: true })
		.range(from, to);

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener el listado de clientes.');
	}

	return {
		items: data ?? [],
		...buildPaginationMeta(count ?? 0, params.page, params.pageSize)
	};
}

export async function getClienteById(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<Cliente | null> {
	const id = parseWithSchema(uuidSchema, rawId);

	const { data, error } = await supabase
		.from('clientes')
		.select('*')
		.eq('id', id)
		.is('deleted_at', null)
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener el cliente.');
	}

	return data;
}

export async function createCliente(
	supabase: SupabaseServerClient,
	rawInput: ClienteCreateInput
): Promise<Cliente> {
	const input = parseWithSchema(clienteCreateSchema, rawInput);

	const { data, error } = await supabase.from('clientes').insert(input).select('*').single();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo crear el cliente.');
	}

	return data;
}

export async function updateCliente(
	supabase: SupabaseServerClient,
	rawId: string,
	rawInput: ClienteUpdateInput
): Promise<Cliente> {
	const id = parseWithSchema(uuidSchema, rawId);
	const input = parseWithSchema(clienteUpdateSchema, rawInput);

	const { data, error } = await supabase
		.from('clientes')
		.update(input)
		.eq('id', id)
		.is('deleted_at', null)
		.select('*')
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo actualizar el cliente.');
	}

	if (!data) {
		throw new DataError('NOT_FOUND', 'El cliente solicitado no existe.', 404);
	}

	return data;
}

export async function softDeleteCliente(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<void> {
	const id = parseWithSchema(uuidSchema, rawId);

	const { data, error } = await supabase
		.from('clientes')
		.update({ deleted_at: new Date().toISOString() })
		.eq('id', id)
		.is('deleted_at', null)
		.select('id')
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo dar de baja al cliente.');
	}

	if (!data) {
		throw new DataError('NOT_FOUND', 'El cliente solicitado no existe.', 404);
	}
}
