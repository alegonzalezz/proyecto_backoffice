import { getWeekStartMonday, shiftIsoDays } from '#lib/calendar.ts';
import { todayBuenosAiresInput } from '#lib/format.ts';
import { isDataError } from '#lib/server/errors.ts';
import {
	listCitasSemana,
	listClientes,
	listEmpleados,
	listHerramientas,
	listProveedores
} from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ platform }) => {
	const renderedAt = new Intl.DateTimeFormat('es-AR', {
		dateStyle: 'full',
		timeStyle: 'medium',
		timeZone: 'America/Argentina/Buenos_Aires'
	}).format(new Date());

	try {
		const supabase = createSupabaseServerClient(platform);
		const lunes = getWeekStartMonday(todayBuenosAiresInput());
		const domingo = shiftIsoDays(lunes, 6);

		const [empleados, clientes, herramientas, herramientasDisponibles, herramientasAsignadas] =
			await Promise.all([
				listEmpleados(supabase, { page: 1, pageSize: 1 }),
				listClientes(supabase, { page: 1, pageSize: 1 }),
				listHerramientas(supabase, { page: 1, pageSize: 1 }),
				listHerramientas(supabase, { page: 1, pageSize: 1, estado: 'disponible' }),
				listHerramientas(supabase, { page: 1, pageSize: 1, estado: 'asignada' })
			]);

		let citasSemana: { total: number; pendientes: number } | null = null;
		try {
			const citas = await listCitasSemana(supabase, {
				fechaDesde: lunes,
				fechaHasta: domingo
			});
			citasSemana = {
				total: citas.length,
				pendientes: citas.filter((c) => c.estado === 'pendiente').length
			};
		} catch {
			// Si todavía no se aplicó la migración de citas, el resto del panel sigue funcionando
			citasSemana = null;
		}

		let proveedoresResumen: { total: number; envioDia: number } | null = null;
		try {
			const [provTotal, provEnvio] = await Promise.all([
				listProveedores(supabase, { page: 1, pageSize: 1 }),
				listProveedores(supabase, { page: 1, pageSize: 1, envioEnElDia: true, estado: 'activo' })
			]);
			proveedoresResumen = {
				total: provTotal.total,
				envioDia: provEnvio.total
			};
		} catch {
			proveedoresResumen = null;
		}

		return {
			renderedAt,
			resumen: {
				empleados: empleados.total,
				clientes: clientes.total,
				herramientas: herramientas.total,
				herramientasDisponibles: herramientasDisponibles.total,
				herramientasAsignadas: herramientasAsignadas.total,
				citasSemana,
				proveedores: proveedoresResumen
			},
			dbError: null as string | null
		};
	} catch (err) {
		const message = isDataError(err) ? err.message : 'No se pudo conectar con la base de datos.';
		return {
			renderedAt,
			resumen: null,
			dbError: message
		};
	}
};
