import type { Cita, CitaConRelaciones, Empleado } from '../database.types';
import { DataError, mapPostgrestError, parseWithSchema } from '../errors';
import {
	citaCambiarEstadoSchema,
	citaCreateSchema,
	citasSemanaParamsSchema,
	citaUpdateSchema,
	uuidSchema,
	type CitaCambiarEstadoInput,
	type CitaCreateInput,
	type CitasSemanaParams,
	type CitaUpdateInput
} from '../schemas';
import type { SupabaseServerClient } from '../supabase';

type EmpleadoResumen = Pick<Empleado, 'id' | 'nombre' | 'apellido' | 'puesto' | 'area' | 'estado'>;

type RawCitaRow = Cita & {
	cliente: CitaConRelaciones['cliente'];
	citas_empleados?: Array<{
		empleado: EmpleadoResumen | null;
	}>;
};

const CITA_SELECT = `
	*,
	cliente:clientes(id, razon_social, cuit, direccion, contacto, telefono),
	citas_empleados(
		empleado:empleados(id, nombre, apellido, puesto, area, estado)
	)
`;

function mapCitaRow(row: RawCitaRow): CitaConRelaciones {
	const empleados = (row.citas_empleados ?? [])
		.map((ce) => ce.empleado)
		.filter((e): e is EmpleadoResumen => e !== null)
		.sort((a, b) => a.apellido.localeCompare(b.apellido, 'es'));

	return {
		id: row.id,
		cliente_id: row.cliente_id,
		fecha: row.fecha,
		hora_inicio: row.hora_inicio.slice(0, 5),
		hora_fin: row.hora_fin.slice(0, 5),
		estado: row.estado,
		comentario_estado: row.comentario_estado,
		observaciones: row.observaciones,
		created_at: row.created_at,
		updated_at: row.updated_at,
		deleted_at: row.deleted_at,
		cliente: row.cliente ?? null,
		empleados
	};
}

export function timeRangesOverlap(
	startA: string,
	endA: string,
	startB: string,
	endB: string
): boolean {
	const a0 = startA.slice(0, 5);
	const a1 = endA.slice(0, 5);
	const b0 = startB.slice(0, 5);
	const b1 = endB.slice(0, 5);
	return a0 < b1 && a1 > b0;
}

async function checkEmpleadosSolapamiento(
	supabase: SupabaseServerClient,
	opts: {
		fecha: string;
		hora_inicio: string;
		hora_fin: string;
		empleadoIds: string[];
		excludeCitaId?: string;
	}
): Promise<void> {
	let query = supabase
		.from('citas')
		.select(
			`
			id,
			hora_inicio,
			hora_fin,
			estado,
			citas_empleados(
				empleado_id,
				empleado:empleados(id, nombre, apellido)
			)
		`
		)
		.eq('fecha', opts.fecha)
		.is('deleted_at', null)
		.neq('estado', 'suspendida');

	if (opts.excludeCitaId) {
		query = query.neq('id', opts.excludeCitaId);
	}

	const { data, error } = await query;
	if (error) {
		throw mapPostgrestError(
			error,
			'No se pudo verificar la disponibilidad horaria de los empleados.'
		);
	}

	const requestedSet = new Set(opts.empleadoIds);
	const conflictos: string[] = [];

	type OverlapRow = {
		id: string;
		hora_inicio: string;
		hora_fin: string;
		citas_empleados?: Array<{
			empleado_id: string;
			empleado: { id: string; nombre: string; apellido: string } | null;
		}>;
	};

	for (const cita of (data ?? []) as unknown as OverlapRow[]) {
		if (!timeRangesOverlap(opts.hora_inicio, opts.hora_fin, cita.hora_inicio, cita.hora_fin)) {
			continue;
		}
		for (const ce of cita.citas_empleados ?? []) {
			if (requestedSet.has(ce.empleado_id)) {
				const nombre = ce.empleado
					? `${ce.empleado.nombre} ${ce.empleado.apellido}`
					: 'Un empleado seleccionado';
				conflictos.push(
					`${nombre} ya tiene cita de ${cita.hora_inicio.slice(0, 5)} a ${cita.hora_fin.slice(0, 5)}`
				);
			}
		}
	}

	if (conflictos.length > 0) {
		const unico = [...new Set(conflictos)];
		const msg = `Superposición de horarios: ${unico.join('; ')}.`;
		throw new DataError('CONFLICT', msg, 409, { empleado_ids: [msg] });
	}
}

async function verificarClienteYEmpleados(
	supabase: SupabaseServerClient,
	clienteId: string,
	empleadoIds: string[]
): Promise<void> {
	const [clienteRes, empleadosRes] = await Promise.all([
		supabase
			.from('clientes')
			.select('id, estado')
			.eq('id', clienteId)
			.is('deleted_at', null)
			.maybeSingle(),
		supabase
			.from('empleados')
			.select('id, nombre, apellido, estado')
			.in('id', empleadoIds)
			.is('deleted_at', null)
	]);

	if (clienteRes.error) {
		throw mapPostgrestError(clienteRes.error, 'No se pudo verificar el cliente.');
	}
	if (!clienteRes.data) {
		throw new DataError('NOT_FOUND', 'El cliente seleccionado no existe.', 404, {
			cliente_id: ['El cliente seleccionado no existe.']
		});
	}

	if (empleadosRes.error) {
		throw mapPostgrestError(empleadosRes.error, 'No se pudieron verificar los empleados.');
	}

	const encontrados = empleadosRes.data ?? [];
	if (encontrados.length !== empleadoIds.length) {
		throw new DataError('NOT_FOUND', 'Uno o más empleados seleccionados no existen.', 404, {
			empleado_ids: ['Uno o más empleados seleccionados no existen.']
		});
	}

	const inactivos = encontrados.filter((e) => e.estado === 'inactivo');
	if (inactivos.length > 0) {
		const nombres = inactivos.map((e) => `${e.nombre} ${e.apellido}`).join(', ');
		const msg = `No se puede asignar citas a empleados inactivos: ${nombres}.`;
		throw new DataError('CONFLICT', msg, 409, { empleado_ids: [msg] });
	}
}

export async function listCitasSemana(
	supabase: SupabaseServerClient,
	rawParams: CitasSemanaParams
): Promise<CitaConRelaciones[]> {
	const params = parseWithSchema(citasSemanaParamsSchema, rawParams);

	let query = supabase
		.from('citas')
		.select(CITA_SELECT)
		.is('deleted_at', null)
		.gte('fecha', params.fechaDesde)
		.lte('fecha', params.fechaHasta);

	if (params.clienteId) {
		query = query.eq('cliente_id', params.clienteId);
	}

	if (params.estado) {
		query = query.eq('estado', params.estado);
	}

	const { data, error } = await query
		.order('fecha', { ascending: true })
		.order('hora_inicio', { ascending: true });

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener el calendario de citas.');
	}

	let citas = ((data ?? []) as unknown as RawCitaRow[]).map(mapCitaRow);

	if (params.empleadoId) {
		citas = citas.filter((c) => c.empleados.some((e) => e.id === params.empleadoId));
	}

	return citas;
}

export async function listCitasByCliente(
	supabase: SupabaseServerClient,
	opts: {
		clienteId: string;
		fechaDesde?: string;
		fechaHasta?: string;
	}
): Promise<CitaConRelaciones[]> {
	const clienteId = parseWithSchema(uuidSchema, opts.clienteId);

	let query = supabase
		.from('citas')
		.select(CITA_SELECT)
		.eq('cliente_id', clienteId)
		.is('deleted_at', null);

	if (opts.fechaDesde) {
		query = query.gte('fecha', opts.fechaDesde);
	}

	if (opts.fechaHasta) {
		query = query.lte('fecha', opts.fechaHasta);
	}

	const { data, error } = await query
		.order('fecha', { ascending: true })
		.order('hora_inicio', { ascending: true });

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener el historial de citas del cliente.');
	}

	return ((data ?? []) as unknown as RawCitaRow[]).map(mapCitaRow);
}

export async function getCitaById(
	supabase: SupabaseServerClient,
	rawId: string
): Promise<CitaConRelaciones | null> {
	const id = parseWithSchema(uuidSchema, rawId);

	const { data, error } = await supabase
		.from('citas')
		.select(CITA_SELECT)
		.eq('id', id)
		.is('deleted_at', null)
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo obtener la cita.');
	}

	if (!data) return null;
	return mapCitaRow(data as unknown as RawCitaRow);
}

export async function createCita(
	supabase: SupabaseServerClient,
	rawInput: CitaCreateInput
): Promise<CitaConRelaciones> {
	const input = parseWithSchema(citaCreateSchema, rawInput);

	await verificarClienteYEmpleados(supabase, input.cliente_id, input.empleado_ids);
	await checkEmpleadosSolapamiento(supabase, {
		fecha: input.fecha,
		hora_inicio: input.hora_inicio,
		hora_fin: input.hora_fin,
		empleadoIds: input.empleado_ids
	});

	const { data: creada, error: insertError } = await supabase
		.from('citas')
		.insert({
			cliente_id: input.cliente_id,
			fecha: input.fecha,
			hora_inicio: input.hora_inicio,
			hora_fin: input.hora_fin,
			estado: 'pendiente',
			observaciones: input.observaciones ?? null
		})
		.select('id')
		.single();

	if (insertError) {
		throw mapPostgrestError(insertError, 'No se pudo crear la cita.');
	}

	const joinRows = input.empleado_ids.map((empleado_id) => ({
		cita_id: creada.id,
		empleado_id
	}));

	const { error: joinError } = await supabase.from('citas_empleados').insert(joinRows);

	if (joinError) {
		await supabase
			.from('citas')
			.update({ deleted_at: new Date().toISOString() })
			.eq('id', creada.id);
		throw mapPostgrestError(joinError, 'No se pudieron vincular los empleados a la cita.');
	}

	const full = await getCitaById(supabase, creada.id);
	if (!full) {
		throw new DataError('DATABASE_ERROR', 'No se pudo recuperar la cita creada.', 500);
	}
	return full;
}

export async function updateCita(
	supabase: SupabaseServerClient,
	rawId: string,
	rawInput: CitaUpdateInput
): Promise<CitaConRelaciones> {
	const id = parseWithSchema(uuidSchema, rawId);
	const input = parseWithSchema(citaUpdateSchema, rawInput);

	const existente = await getCitaById(supabase, id);
	if (!existente) {
		throw new DataError('NOT_FOUND', 'La cita solicitada no existe.', 404);
	}

	await verificarClienteYEmpleados(supabase, input.cliente_id, input.empleado_ids);

	// Las citas suspendidas no bloquean ni chocan con otros horarios
	if (input.estado !== 'suspendida') {
		await checkEmpleadosSolapamiento(supabase, {
			fecha: input.fecha,
			hora_inicio: input.hora_inicio,
			hora_fin: input.hora_fin,
			empleadoIds: input.empleado_ids,
			excludeCitaId: id
		});
	}

	const { error: updateError } = await supabase
		.from('citas')
		.update({
			cliente_id: input.cliente_id,
			fecha: input.fecha,
			hora_inicio: input.hora_inicio,
			hora_fin: input.hora_fin,
			estado: input.estado,
			comentario_estado: input.comentario_estado ?? null,
			observaciones: input.observaciones ?? null
		})
		.eq('id', id)
		.is('deleted_at', null);

	if (updateError) {
		throw mapPostgrestError(updateError, 'No se pudo actualizar la cita.');
	}

	// Sincronizar cuadrilla de empleados
	const { error: deleteJoinError } = await supabase
		.from('citas_empleados')
		.delete()
		.eq('cita_id', id);

	if (deleteJoinError) {
		throw mapPostgrestError(deleteJoinError, 'No se pudo actualizar los empleados de la cita.');
	}

	const { error: insertJoinError } = await supabase
		.from('citas_empleados')
		.insert(input.empleado_ids.map((empleado_id) => ({ cita_id: id, empleado_id })));

	if (insertJoinError) {
		throw mapPostgrestError(insertJoinError, 'No se pudo guardar los empleados de la cita.');
	}

	const actualizada = await getCitaById(supabase, id);
	if (!actualizada) {
		throw new DataError('NOT_FOUND', 'La cita solicitada no existe.', 404);
	}
	return actualizada;
}

export async function cambiarEstadoCita(
	supabase: SupabaseServerClient,
	rawId: string,
	rawInput: CitaCambiarEstadoInput
): Promise<CitaConRelaciones> {
	const id = parseWithSchema(uuidSchema, rawId);
	const input = parseWithSchema(citaCambiarEstadoSchema, rawInput);

	const existente = await getCitaById(supabase, id);
	if (!existente) {
		throw new DataError('NOT_FOUND', 'La cita solicitada no existe.', 404);
	}

	// Si se reactiva una cita que estaba suspendida, volver a verificar solapamientos
	if (existente.estado === 'suspendida' && input.estado !== 'suspendida') {
		await checkEmpleadosSolapamiento(supabase, {
			fecha: existente.fecha,
			hora_inicio: existente.hora_inicio,
			hora_fin: existente.hora_fin,
			empleadoIds: existente.empleados.map((e) => e.id),
			excludeCitaId: id
		});
	}

	const payload: {
		estado: Cita['estado'];
		comentario_estado: string | null;
		observaciones?: string | null;
	} = {
		estado: input.estado,
		comentario_estado: input.comentario_estado ?? null
	};

	if (input.observaciones !== undefined) {
		payload.observaciones = input.observaciones;
	}

	const { error } = await supabase
		.from('citas')
		.update(payload)
		.eq('id', id)
		.is('deleted_at', null);

	if (error) {
		throw mapPostgrestError(error, 'No se pudo actualizar el estado de la cita.');
	}

	const actualizada = await getCitaById(supabase, id);
	if (!actualizada) {
		throw new DataError('NOT_FOUND', 'La cita solicitada no existe.', 404);
	}
	return actualizada;
}

export async function softDeleteCita(supabase: SupabaseServerClient, rawId: string): Promise<void> {
	const id = parseWithSchema(uuidSchema, rawId);

	const { data, error } = await supabase
		.from('citas')
		.update({ deleted_at: new Date().toISOString() })
		.eq('id', id)
		.is('deleted_at', null)
		.select('id')
		.maybeSingle();

	if (error) {
		throw mapPostgrestError(error, 'No se pudo dar de baja la cita.');
	}

	if (!data) {
		throw new DataError('NOT_FOUND', 'La cita solicitada no existe.', 404);
	}
}
