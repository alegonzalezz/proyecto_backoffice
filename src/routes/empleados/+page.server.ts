import type { EstadoEmpleado } from '#lib/server/database.types.ts';
import { isDataError } from '#lib/server/errors.ts';
import { listEmpleados } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

const ESTADOS_VALIDOS = new Set<EstadoEmpleado>(['activo', 'inactivo', 'licencia']);

export const load: PageServerLoad = async ({ platform, url }) => {
	const q = url.searchParams.get('q')?.trim() ?? '';
	const estadoParam = url.searchParams.get('estado')?.trim() ?? '';
	const estado = ESTADOS_VALIDOS.has(estadoParam as EstadoEmpleado)
		? (estadoParam as EstadoEmpleado)
		: undefined;
	const pageRaw = Number(url.searchParams.get('page') ?? '1');
	const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;
	const eliminado = url.searchParams.get('eliminado') === '1';

	try {
		const supabase = createSupabaseServerClient(platform);
		const resultado = await listEmpleados(supabase, {
			page,
			pageSize: 10,
			q: q || undefined,
			estado
		});

		return {
			resultado,
			filtros: { q, estado: estado ?? '' },
			eliminado,
			loadError: null as string | null
		};
	} catch (err) {
		return {
			resultado: { items: [], total: 0, page: 1, pageSize: 10, totalPages: 1 },
			filtros: { q, estado: estado ?? '' },
			eliminado,
			loadError: isDataError(err) ? err.message : 'No se pudo cargar el listado de empleados.'
		};
	}
};
