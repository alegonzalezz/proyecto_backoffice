// Ver https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		interface Platform {
			env: {
				SUPABASE_URL: string;
				SUPABASE_SERVICE_ROLE_KEY: string;
			};
			cf: CfProperties;
			ctx: ExecutionContext;
		}
	}
}

export {};
