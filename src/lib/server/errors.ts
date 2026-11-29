import type { PostgrestError } from '@supabase/supabase-js';
import type { z } from 'zod';

export type DataErrorCode =
	| 'VALIDATION_ERROR'
	| 'NOT_FOUND'
	| 'CONFLICT'
	| 'REFERENCE_ERROR'
	| 'CONFIG_ERROR'
	| 'DATABASE_ERROR';

export class DataError extends Error {
	readonly code: DataErrorCode;
	readonly status: number;
	readonly fieldErrors?: Record<string, string[]>;

	constructor(
		code: DataErrorCode,
		message: string,
		status: number,
		fieldErrors?: Record<string, string[]>
	) {
		super(message);
		this.name = 'DataError';
		this.code = code;
		this.status = status;
		this.fieldErrors = fieldErrors;
	}
}

export function isDataError(error: unknown): error is DataError {
	return error instanceof DataError;
}

export function parseWithSchema<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
	const result = schema.safeParse(input);

	if (result.success) {
		return result.data;
	}

	const fieldErrors: Record<string, string[]> = {};
	for (const issue of result.error.issues) {
		const key = issue.path.length > 0 ? issue.path.join('.') : '_form';
		if (!fieldErrors[key]) {
			fieldErrors[key] = [];
		}
		fieldErrors[key].push(issue.message);
	}

	const firstMessage = result.error.issues[0]?.message ?? 'Los datos ingresados no son válidos.';
	throw new DataError('VALIDATION_ERROR', firstMessage, 400, fieldErrors);
}

const UNIQUE_CONSTRAINT_MESSAGES: Record<string, { message: string; field?: string }> = {
	empleados_email_activo_uidx: {
		message: 'Ya existe un empleado activo con ese email.',
		field: 'email'
	},
	clientes_cuit_activo_uidx: {
		message: 'Ya existe un cliente activo con ese CUIT.',
		field: 'cuit'
	},
	clientes_email_activo_uidx: {
		message: 'Ya existe un cliente activo con ese email.',
		field: 'email'
	},
	herramientas_codigo_serie_activo_uidx: {
		message: 'Ya existe una herramienta activa con ese código/serie.',
		field: 'codigo_serie'
	},
	asignaciones_herramienta_activa_uidx: {
		message: 'La herramienta ya tiene una asignación activa sin devolver.',
		field: 'herramienta_id'
	},
	proveedores_cuit_activo_uidx: {
		message: 'Ya existe un proveedor activo con ese CUIT.',
		field: 'cuit'
	}
};

export function mapPostgrestError(error: PostgrestError, fallbackMessage: string): DataError {
	const detailsText = `${error.message ?? ''} ${error.details ?? ''}`;

	if (error.code === '23505') {
		for (const [constraint, info] of Object.entries(UNIQUE_CONSTRAINT_MESSAGES)) {
			if (detailsText.includes(constraint)) {
				return new DataError(
					'CONFLICT',
					info.message,
					409,
					info.field ? { [info.field]: [info.message] } : undefined
				);
			}
		}
		return new DataError('CONFLICT', 'Ya existe un registro con esos datos únicos.', 409);
	}

	if (error.code === '23503') {
		return new DataError(
			'REFERENCE_ERROR',
			'La operación referencia un registro inexistente o todavía vinculado.',
			409
		);
	}

	if (error.code === '23514') {
		if (detailsText.includes('asignaciones_fechas_chk')) {
			return new DataError(
				'VALIDATION_ERROR',
				'La fecha de devolución no puede ser anterior a la fecha de entrega.',
				400,
				{
					fecha_devolucion: ['La fecha de devolución no puede ser anterior a la fecha de entrega.']
				}
			);
		}
		if (detailsText.includes('citas_comentario_suspendida_chk')) {
			return new DataError(
				'VALIDATION_ERROR',
				'El comentario es obligatorio cuando la cita se marca como suspendida.',
				400,
				{
					comentario_estado: [
						'El comentario es obligatorio cuando la cita se marca como suspendida.'
					]
				}
			);
		}
		if (detailsText.includes('citas_observaciones_len_chk')) {
			return new DataError(
				'VALIDATION_ERROR',
				'Las observaciones no pueden superar los 100 caracteres.',
				400,
				{
					observaciones: ['Las observaciones no pueden superar los 100 caracteres.']
				}
			);
		}
		if (detailsText.includes('citas_horario_valido_chk')) {
			return new DataError(
				'VALIDATION_ERROR',
				'El horario debe estar entre 07:00 y 21:00 en bloques de 30 minutos, con fin posterior al inicio.',
				400,
				{
					hora_fin: [
						'El horario debe estar entre 07:00 y 21:00 en bloques de 30 minutos, con fin posterior al inicio.'
					]
				}
			);
		}
		if (detailsText.includes('proveedores_cbu_cvu_chk')) {
			return new DataError(
				'VALIDATION_ERROR',
				'El CBU/CVU debe tener exactamente 22 dígitos numéricos.',
				400,
				{
					cbu_cvu: ['El CBU/CVU debe tener exactamente 22 dígitos numéricos.']
				}
			);
		}
		return new DataError('VALIDATION_ERROR', 'Los datos no cumplen las reglas de validación.', 400);
	}

	if (error.code === '22P02') {
		return new DataError(
			'VALIDATION_ERROR',
			'El identificador o formato recibido no es válido.',
			400
		);
	}

	if (error.code === 'PGRST116') {
		return new DataError('NOT_FOUND', 'El registro solicitado no existe.', 404);
	}

	return new DataError('DATABASE_ERROR', fallbackMessage, 500);
}
