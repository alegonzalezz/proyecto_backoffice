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

export const empleadoCreateSchema = z.object({
	nombre: nonEmptyText('El nombre', 120),
	apellido: nonEmptyText('El apellido', 120),
	email: emailSchema,
	puesto: nonEmptyText('El puesto', 120),
	area: nonEmptyText('El área', 120),
	fecha_ingreso: isoDateSchema('La fecha de ingreso'),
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
