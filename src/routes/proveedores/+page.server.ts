import type { EstadoProveedor } from '#lib/server/database.types.ts';
import { isDataError } from '#lib/server/errors.ts';
import { listProveedores, listProveedoresRubros } from '#lib/server/repositories/index.ts';
import { createSupabaseServerClient } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

const ESTADOS_VALIDOS = new Set<EstadoProveedor>(['activo', 'inactivo']);

export const load: PageServerLoad = async ({ platform, url }) => {
	const q = url.searchParams.get('q')?.trim() ?? '';
	const rubro = url.searchParams.get('rubro')?.trim() ?? '';
	const envioParam = url.searchParams.get('envio')?.trim() ?? '';
	const envioEnElDia = envioParam === '1' ? true : undefined;
	const estadoParam = url.searchParams.get('estado')?.trim() ?? '';
	const estado = ESTADOS_VALIDOS.has(estadoParam as EstadoProveedor)
		? (estadoParam as EstadoProveedor)
		: undefined;
	const pageRaw = Number(url.searchParams.get('page') ?? '1');
	const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;
	const eliminado = url.searchParams.get('eliminado') === '1';

	try {
		const supabase = createSupabaseServerClient(platform);
		const [resultado, rubros] = await Promise.all([
			listProveedores(supabase, {
				page,
				pageSize: 10,
				q: q || undefined,
				rubro: rubro || undefined,
				envioEnElDia,
				estado
			}),
			listProveedoresRubros(supabase)
		]);

		return {
			resultado,
			rubros,
			filtros: {
				q,
				rubro,
				envio: envioEnElDia ? '1' : '',
				estado: estado ?? ''
			},
			eliminado,
			loadError: null as string | null
		};
	} catch (err) {
		return {
			resultado: { items: [], total: 0, page: 1, pageSize: 10, totalPages: 1 },
			rubros: [] as string[],
			filtros: {
				q,
				rubro,
				envio: envioEnElDia ? '1' : '',
				estado: estado ?? ''
			},
			eliminado,
			loadError: isDataError(err) ? err.message : 'No se pudo cargar el listado de proveedores.'
		};
	}
};
