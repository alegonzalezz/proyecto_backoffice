import {
	formatWeekRangeLabel,
	getWeekDays,
	getWeekStartMonday,
	isValidCalendarIsoDate,
	shiftIsoDays
} from '#lib/calendar.ts';
import { todayBuenosAiresInput } from '#lib/format.ts';
import type { CitaConRelaciones, EstadoCita } from '#lib/server/database.types.ts';
import { isDataError } from '#lib/server/errors.ts';
import { listCitasSemana, listClientes, listEmpleados } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

const ESTADOS_VALIDOS = new Set<EstadoCita>(['pendiente', 'finalizada', 'suspendida']);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const load: PageServerLoad = async ({ platform, url }) => {
	const hoy = todayBuenosAiresInput();
	const semanaParam = url.searchParams.get('semana')?.trim() ?? '';
	const fechaBase = isValidCalendarIsoDate(semanaParam) ? semanaParam : hoy;
	const lunes = getWeekStartMonday(fechaBase);
	const domingo = shiftIsoDays(lunes, 6);
	const lunesActual = getWeekStartMonday(hoy);

	const semanaAnterior = shiftIsoDays(lunes, -7);
	const semanaSiguiente = shiftIsoDays(lunes, 7);
	const dias = getWeekDays(lunes, hoy);
	const rangoLabel = formatWeekRangeLabel(lunes);

	const empleadoParam = url.searchParams.get('empleado')?.trim() ?? '';
	const clienteParam = url.searchParams.get('cliente')?.trim() ?? '';
	const estadoParam = url.searchParams.get('estado')?.trim() ?? '';

	const empleadoId = UUID_REGEX.test(empleadoParam) ? empleadoParam : undefined;
	const clienteId = UUID_REGEX.test(clienteParam) ? clienteParam : undefined;
	const estado = ESTADOS_VALIDOS.has(estadoParam as EstadoCita)
		? (estadoParam as EstadoCita)
		: undefined;

	const creada = url.searchParams.get('creada') === '1';
	const eliminada = url.searchParams.get('eliminada') === '1';

	let citas: CitaConRelaciones[] = [];
	let empleadosFiltro: Array<{ id: string; nombre: string; apellido: string }> = [];
	let clientesFiltro: Array<{ id: string; razon_social: string }> = [];
	let loadError: string | null = null;

	try {
		const supabase = createSupabaseServerClient(platform);
		const [citasRes, empRes, cliRes] = await Promise.all([
			listCitasSemana(supabase, {
				fechaDesde: lunes,
				fechaHasta: domingo,
				empleadoId,
				clienteId,
				estado
			}),
			listEmpleados(supabase, { page: 1, pageSize: 50 }),
			listClientes(supabase, { page: 1, pageSize: 50 })
		]);

		citas = citasRes;
		empleadosFiltro = empRes.items.map((e) => ({
			id: e.id,
			nombre: e.nombre,
			apellido: e.apellido
		}));
		clientesFiltro = cliRes.items.map((c) => ({
			id: c.id,
			razon_social: c.razon_social
		}));
	} catch (err) {
		loadError = isDataError(err) ? err.message : 'No se pudo cargar el calendario de citas.';
	}

	const resumen = {
		total: citas.length,
		pendientes: citas.filter((c) => c.estado === 'pendiente').length,
		finalizadas: citas.filter((c) => c.estado === 'finalizada').length,
		suspendidas: citas.filter((c) => c.estado === 'suspendida').length
	};

	return {
		lunes,
		domingo,
		lunesActual,
		semanaAnterior,
		semanaSiguiente,
		esSemanaActual: lunes === lunesActual,
		rangoLabel,
		dias,
		citas,
		resumen,
		empleadosFiltro,
		clientesFiltro,
		filtros: {
			empleado: empleadoId ?? '',
			cliente: clienteId ?? '',
			estado: estado ?? ''
		},
		creada,
		eliminada,
		loadError
	};
};
