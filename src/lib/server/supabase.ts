import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env as workerEnv } from 'cloudflare:workers';
import type { Database } from './database.types';
import { DataError } from './errors';

export type SupabaseServerClient = SupabaseClient<Database>;

export interface SupabaseEnv {
	SUPABASE_URL?: string;
	SUPABASE_SERVICE_ROLE_KEY?: string;
}

/**
 * Crea un cliente de Supabase por request usando las credenciales del entorno
 * del Worker (`cloudflare:workers` `env`, o `platform.env` / override en tests).
 * Nunca se instancia como singleton global ni se expone al navegador.
 */
export function createSupabaseServerClient(
	platformOrEnv?: App.Platform | { env?: SupabaseEnv } | undefined
): SupabaseServerClient {
	const env: SupabaseEnv | undefined = platformOrEnv?.env ?? (workerEnv as SupabaseEnv | undefined);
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
