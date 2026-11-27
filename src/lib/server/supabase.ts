import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { DataError } from './errors';

export type SupabaseServerClient = SupabaseClient<Database>;

export interface SupabaseEnv {
	SUPABASE_URL?: string;
	SUPABASE_SERVICE_ROLE_KEY?: string;
}

/**
 * Crea un cliente de Supabase por request usando las credenciales de `platform.env`.
 * Nunca se instancia como singleton global ni se expone al navegador.
 */
export function createSupabaseServerClient(
	platformOrEnv: App.Platform | { env?: SupabaseEnv } | undefined
): SupabaseServerClient {
	const env = platformOrEnv?.env;
	const url = env?.SUPABASE_URL?.trim();
	const serviceRoleKey = env?.SUPABASE_SERVICE_ROLE_KEY?.trim();

	if (!url || !serviceRoleKey) {
		throw new DataError(
			'CONFIG_ERROR',
			'Faltan las credenciales de Supabase en el entorno del servidor (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).',
			500
		);
	}

	return createClient<Database>(url, serviceRoleKey, {
		auth: {
			persistSession: false,
			autoRefreshToken: false,
			detectSessionInUrl: false
		}
	});
}
