// Ver https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace Cloudflare {
		interface Env {
			SUPABASE_URL?: string;
			SUPABASE_SERVICE_ROLE_KEY?: string;
			CF_ACCESS_TEAM_DOMAIN?: string;
			CF_ACCESS_AUD?: string;
			DEV_BYPASS_ACCESS?: string;
			DEV_USER_EMAIL?: string;
		}
	}

	namespace App {
		// interface Error {}
		interface Locals {
			user?: {
				email: string;
				iat: number;
			};
		}
		// interface PageData {}
		// interface PageState {}
		interface Platform {
			env: Cloudflare.Env;
			cf: CfProperties;
			ctx: ExecutionContext;
		}
	}
}

export {};
