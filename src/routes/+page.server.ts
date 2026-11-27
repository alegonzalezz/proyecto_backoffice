import { isDataError } from '#lib/server/errors.ts';
import { listClientes, listEmpleados, listHerramientas } from '#lib/server/repositories/index.ts';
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
		const [empleados, clientes, herramientas, herramientasDisponibles, herramientasAsignadas] =
			await Promise.all([
				listEmpleados(supabase, { page: 1, pageSize: 1 }),
				listClientes(supabase, { page: 1, pageSize: 1 }),
				listHerramientas(supabase, { page: 1, pageSize: 1 }),
				listHerramientas(supabase, { page: 1, pageSize: 1, estado: 'disponible' }),
				listHerramientas(supabase, { page: 1, pageSize: 1, estado: 'asignada' })
			]);

		return {
			renderedAt,
			resumen: {
				empleados: empleados.total,
				clientes: clientes.total,
				herramientas: herramientas.total,
				herramientasDisponibles: herramientasDisponibles.total,
				herramientasAsignadas: herramientasAsignadas.total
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
