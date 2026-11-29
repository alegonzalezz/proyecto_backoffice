import { z } from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const CUIT_REGEX = /^\d{2}-\d{8}-\d$/;

function isValidIsoDate(value: string): boolean {
	if (!ISO_DATE_REGEX.test(value)) return false;
	const [year, month, day] = value.split('-').map(Number);
	const date = new Date(Date.UTC(year, month - 1, day));
	return (
		date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
	);
}

export const uuidSchema = z.string().trim().uuid('El identificador debe ser un UUID válido.');

const nonEmptyText = (label: string, max = 160) =>
	z
		.string()
		.trim()
		.min(1, `${label} es obligatorio.`)
		.max(max, `${label} no puede superar los ${max} caracteres.`);

const optionalText = (label: string, max = 300) =>
	z
		.string()
		.trim()
		.max(max, `${label} no puede superar los ${max} caracteres.`)
		.transform((v) => (v === '' ? null : v))
		.nullable()
		.optional();

const emailSchema = z
	.string()
	.trim()
	.min(1, 'El email es obligatorio.')
	.max(254, 'El email es demasiado largo.')
	.email('Ingresá un email válido.')
	.transform((v) => v.toLowerCase());

const isoDateSchema = (label: string) =>
	z.string().trim().refine(isValidIsoDate, `${label} debe tener formato AAAA-MM-DD válido.`);

// ============================================================================
// Paginación y búsqueda compartida
// ============================================================================

export const baseListParamsSchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	pageSize: z.coerce.number().int().min(1).max(50).default(10),
	q: z
		.string()
		.trim()
		.max(120)
		.optional()
		.transform((v) => (v && v.length > 0 ? v : undefined))
});

/**
 * Escapa caracteres especiales de PostgREST (.or) y comodines de ILIKE.
 */
export function sanitizeSearchTerm(term: string): string {
	return term
		.replace(/\\/g, '\\\\')
		.replace(/%/g, '\\%')
		.replace(/_/g, '\\_')
		.replace(/[(),]/g, ' ')
		.trim();
}

export function buildPaginationMeta(total: number, page: number, pageSize: number) {
	const totalPages = Math.max(1, Math.ceil(total / pageSize));
	return { total, page, pageSize, totalPages };
}

// ============================================================================
// Empleados
// ============================================================================

export const estadoEmpleadoSchema = z.enum(['activo', 'inactivo', 'licencia'], {
	message: 'El estado del empleado debe ser activo, inactivo o licencia.'
});

const numericField = (label: string, min: number, max: number) =>
	z.preprocess(
		(val) => {
			if (typeof val === 'string') {
				const trimmed = val.trim().replace(',', '.');
				if (trimmed === '') return Number.NaN;
				return Number(trimmed);
			}
			return val;
		},
		z
			.number({ message: `${label} debe ser un número válido.` })
			.finite(`${label} debe ser un número válido.`)
			.min(min, `${label} debe ser mayor o igual a ${min}.`)
			.max(max, `${label} no puede superar ${max}.`)
	);

export const empleadoCreateSchema = z.object({
	nombre: nonEmptyText('El nombre', 120),
	apellido: nonEmptyText('El apellido', 120),
	email: emailSchema,
	puesto: nonEmptyText('El puesto', 120),
	area: nonEmptyText('El área', 120),
	fecha_ingreso: isoDateSchema('La fecha de ingreso'),
	salario: numericField('El salario', 0, 9999999999.99).default(0),
	estado: estadoEmpleadoSchema.default('activo')
});

export const empleadoUpdateSchema = empleadoCreateSchema
	.partial()
	.refine((obj) => Object.keys(obj).length > 0, {
		message: 'Debés enviar al menos un campo para actualizar.'
	});

export const empleadoListParamsSchema = baseListParamsSchema.extend({
	estado: estadoEmpleadoSchema.optional(),
	area: z
		.string()
		.trim()
		.max(120)
		.optional()
		.transform((v) => (v && v.length > 0 ? v : undefined))
});

// ============================================================================
// Clientes
// ============================================================================

export const estadoClienteSchema = z.enum(['activo', 'inactivo'], {
	message: 'El estado del cliente debe ser activo o inactivo.'
});

export const cuitSchema = z
	.string()
	.trim()
	.transform((raw) => {
		const digits = raw.replace(/\D/g, '');
		if (digits.length === 11) {
			return `${digits.slice(0, 2)}-${digits.slice(2, 10)}-${digits.slice(10)}`;
		}
		return raw;
	})
	.refine((v) => CUIT_REGEX.test(v), 'El CUIT debe tener el formato XX-XXXXXXXX-X (11 dígitos).');

export const clienteCreateSchema = z.object({
	razon_social: nonEmptyText('La razón social', 180),
	cuit: cuitSchema,
	contacto: nonEmptyText('El contacto', 140),
	email: emailSchema,
	telefono: optionalText('El teléfono', 60),
	direccion: optionalText('La dirección', 240),
	horas_semanales: numericField('Las horas semanales', 0, 168).default(0),
	estado: estadoClienteSchema.default('activo')
});

export const clienteUpdateSchema = clienteCreateSchema
	.partial()
	.refine((obj) => Object.keys(obj).length > 0, {
		message: 'Debés enviar al menos un campo para actualizar.'
	});

export const clienteListParamsSchema = baseListParamsSchema.extend({
	estado: estadoClienteSchema.optional()
});

// ============================================================================
// Herramientas
// ============================================================================

export const estadoHerramientaSchema = z.enum(['disponible', 'asignada', 'mantenimiento', 'baja'], {
	message: 'El estado de la herramienta debe ser disponible, asignada, mantenimiento o baja.'
});

export const herramientaCreateSchema = z.object({
	nombre: nonEmptyText('El nombre', 160),
	codigo_serie: nonEmptyText('El código/serie', 80),
	categoria: nonEmptyText('La categoría', 100),
	estado: estadoHerramientaSchema.default('disponible')
});

export const herramientaUpdateSchema = herramientaCreateSchema
	.partial()
	.refine((obj) => Object.keys(obj).length > 0, {
		message: 'Debés enviar al menos un campo para actualizar.'
	});

export const herramientaListParamsSchema = baseListParamsSchema.extend({
	estado: estadoHerramientaSchema.optional(),
	categoria: z
		.string()
		.trim()
		.max(100)
		.optional()
		.transform((v) => (v && v.length > 0 ? v : undefined))
});

// ============================================================================
// Asignaciones
// ============================================================================

export const asignacionCreateSchema = z.object({
	herramienta_id: uuidSchema,
	empleado_id: uuidSchema,
	fecha_entrega: isoDateSchema('La fecha de entrega').optional(),
	observaciones: optionalText('Las observaciones', 500)
});

export const asignacionDevolverSchema = z.object({
	fecha_devolucion: isoDateSchema('La fecha de devolución').optional(),
	observaciones: optionalText('Las observaciones', 500)
});

export const asignacionListParamsSchema = baseListParamsSchema.extend({
	herramienta_id: uuidSchema.optional(),
	empleado_id: uuidSchema.optional(),
	soloActivas: z.coerce.boolean().optional()
});

// ============================================================================
// Citas (calendario semanal)
// ============================================================================

export const estadoCitaSchema = z.enum(['pendiente', 'finalizada', 'suspendida'], {
	message: 'El estado de la cita debe ser pendiente, finalizada o suspendida.'
});

const HALF_HOUR_TIME_REGEX = /^([01]\d|2[0-3]):(00|30)(?::00)?$/;

function normalizeHalfHourTime(value: string): string {
	const match = HALF_HOUR_TIME_REGEX.exec(value.trim());
	if (!match) return value.trim();
	return `${match[1]}:${match[2]}`;
}

function halfHourToMinutes(hhmm: string): number {
	const [h, m] = hhmm.split(':').map(Number);
	return h * 60 + m;
}

const horaInicioCitaSchema = z
	.string()
	.trim()
	.transform(normalizeHalfHourTime)
	.refine((v) => {
		if (!HALF_HOUR_TIME_REGEX.test(v)) return false;
		const mins = halfHourToMinutes(v);
		return mins >= 7 * 60 && mins <= 20 * 60 + 30;
	}, 'La hora de inicio debe estar entre 07:00 y 20:30 en bloques de 30 minutos.');

const horaFinCitaSchema = z
	.string()
	.trim()
	.transform(normalizeHalfHourTime)
	.refine((v) => {
		if (!HALF_HOUR_TIME_REGEX.test(v)) return false;
		const mins = halfHourToMinutes(v);
		return mins >= 7 * 60 + 30 && mins <= 21 * 60;
	}, 'La hora de fin debe estar entre 07:30 y 21:00 en bloques de 30 minutos.');

export const observacionesCitaSchema = z
	.string()
	.trim()
	.max(100, 'Las observaciones no pueden superar los 100 caracteres.')
	.transform((v) => (v === '' ? null : v))
	.nullable()
	.optional();

export const comentarioEstadoCitaSchema = z
	.string()
	.trim()
	.max(500, 'El comentario no puede superar los 500 caracteres.')
	.transform((v) => (v === '' ? null : v))
	.nullable()
	.optional();

const empleadoIdsSchema = z
	.array(uuidSchema)
	.min(1, 'Debés seleccionar al menos un empleado para la cita.')
	.transform((ids) => [...new Set(ids)]);

export const citaCreateSchema = z
	.object({
		cliente_id: uuidSchema,
		empleado_ids: empleadoIdsSchema,
		fecha: isoDateSchema('La fecha'),
		hora_inicio: horaInicioCitaSchema,
		hora_fin: horaFinCitaSchema,
		observaciones: observacionesCitaSchema
	})
	.refine((data) => halfHourToMinutes(data.hora_fin) > halfHourToMinutes(data.hora_inicio), {
		path: ['hora_fin'],
		message: 'La hora de fin debe ser posterior a la hora de inicio.'
	});

export const citaUpdateSchema = z
	.object({
		cliente_id: uuidSchema,
		empleado_ids: empleadoIdsSchema,
		fecha: isoDateSchema('La fecha'),
		hora_inicio: horaInicioCitaSchema,
		hora_fin: horaFinCitaSchema,
		estado: estadoCitaSchema,
		comentario_estado: comentarioEstadoCitaSchema,
		observaciones: observacionesCitaSchema
	})
	.refine((data) => halfHourToMinutes(data.hora_fin) > halfHourToMinutes(data.hora_inicio), {
		path: ['hora_fin'],
		message: 'La hora de fin debe ser posterior a la hora de inicio.'
	})
	.refine(
		(data) =>
			data.estado !== 'suspendida' ||
			(typeof data.comentario_estado === 'string' && data.comentario_estado.trim().length > 0),
		{
			path: ['comentario_estado'],
			message: 'El comentario es obligatorio cuando la cita se marca como suspendida.'
		}
	);

export const citaCambiarEstadoSchema = z
	.object({
		estado: estadoCitaSchema,
		comentario_estado: comentarioEstadoCitaSchema,
		observaciones: observacionesCitaSchema
	})
	.refine(
		(data) =>
			data.estado !== 'suspendida' ||
			(typeof data.comentario_estado === 'string' && data.comentario_estado.trim().length > 0),
		{
			path: ['comentario_estado'],
			message: 'El comentario es obligatorio cuando la cita se marca como suspendida.'
		}
	);

export const citasSemanaParamsSchema = z.object({
	fechaDesde: isoDateSchema('La fecha desde'),
	fechaHasta: isoDateSchema('La fecha hasta'),
	empleadoId: uuidSchema.optional(),
	clienteId: uuidSchema.optional(),
	estado: estadoCitaSchema.optional()
});

// ============================================================================
// Proveedores
// ============================================================================

export const estadoProveedorSchema = z.enum(['activo', 'inactivo'], {
	message: 'El estado del proveedor debe ser activo o inactivo.'
});

const CBU_CVU_REGEX = /^\d{22}$/;

const optionalCuitSchema = z
	.string()
	.trim()
	.transform((raw) => {
		if (raw === '') return null;
		const digits = raw.replace(/\D/g, '');
		if (digits.length === 11) {
			return `${digits.slice(0, 2)}-${digits.slice(2, 10)}-${digits.slice(10)}`;
		}
		return raw;
	})
	.refine(
		(v) => v === null || CUIT_REGEX.test(v),
		'El CUIT debe tener el formato XX-XXXXXXXX-X (11 dígitos).'
	)
	.nullable()
	.optional();

const optionalEmailSchema = z
	.string()
	.trim()
	.transform((v) => (v === '' ? null : v.toLowerCase()))
	.refine((v) => v === null || z.string().email().safeParse(v).success, 'Ingresá un email válido.')
	.nullable()
	.optional();

const optionalCbuCvuSchema = z
	.string()
	.trim()
	.transform((raw) => {
		if (raw === '') return null;
		return raw.replace(/[\s-]/g, '');
	})
	.refine(
		(v) => v === null || CBU_CVU_REGEX.test(v),
		'El CBU/CVU debe tener exactamente 22 dígitos numéricos.'
	)
	.nullable()
	.optional();

export const proveedorCreateSchema = z.object({
	razon_social: nonEmptyText('La razón social o nombre', 180),
	cuit: optionalCuitSchema,
	rubro: nonEmptyText('El rubro', 100),
	que_vende: nonEmptyText('Qué vende', 500),
	zona: nonEmptyText('La zona', 120),
	direccion: optionalText('La dirección', 240),
	horario_atencion: optionalText('El horario de atención', 160),
	contacto: optionalText('El contacto', 140),
	telefono: optionalText('El teléfono', 60),
	email: optionalEmailSchema,
	cbu_cvu: optionalCbuCvuSchema,
	alias_pago: optionalText('El alias', 80),
	envio_en_el_dia: z.boolean().default(false),
	retiro_en_local: z.boolean().default(true),
	condicion_pago: optionalText('La condición de pago', 140),
	notas: optionalText('Las notas', 500),
	estado: estadoProveedorSchema.default('activo')
});

export const proveedorUpdateSchema = proveedorCreateSchema
	.partial()
	.refine((obj) => Object.keys(obj).length > 0, {
		message: 'Debés enviar al menos un campo para actualizar.'
	});

export const proveedorListParamsSchema = baseListParamsSchema.extend({
	estado: estadoProveedorSchema.optional(),
	rubro: z
		.string()
		.trim()
		.max(100)
		.optional()
		.transform((v) => (v && v.length > 0 ? v : undefined)),
	envioEnElDia: z.boolean().optional()
});

export type EmpleadoCreateInput = z.input<typeof empleadoCreateSchema>;
export type EmpleadoUpdateInput = z.input<typeof empleadoUpdateSchema>;
export type EmpleadoListParams = z.input<typeof empleadoListParamsSchema>;

export type ClienteCreateInput = z.input<typeof clienteCreateSchema>;
export type ClienteUpdateInput = z.input<typeof clienteUpdateSchema>;
export type ClienteListParams = z.input<typeof clienteListParamsSchema>;

export type HerramientaCreateInput = z.input<typeof herramientaCreateSchema>;
export type HerramientaUpdateInput = z.input<typeof herramientaUpdateSchema>;
export type HerramientaListParams = z.input<typeof herramientaListParamsSchema>;

export type AsignacionCreateInput = z.input<typeof asignacionCreateSchema>;
export type AsignacionDevolverInput = z.input<typeof asignacionDevolverSchema>;
export type AsignacionListParams = z.input<typeof asignacionListParamsSchema>;

export type CitaCreateInput = z.input<typeof citaCreateSchema>;
export type CitaUpdateInput = z.input<typeof citaUpdateSchema>;
export type CitaCambiarEstadoInput = z.input<typeof citaCambiarEstadoSchema>;
export type CitasSemanaParams = z.input<typeof citasSemanaParamsSchema>;

export type ProveedorCreateInput = z.input<typeof proveedorCreateSchema>;
export type ProveedorUpdateInput = z.input<typeof proveedorUpdateSchema>;
export type ProveedorListParams = z.input<typeof proveedorListParamsSchema>;
