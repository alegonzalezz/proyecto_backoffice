<script lang="ts">
	let {
		baseHref,
		page,
		totalPages,
		total,
		params = {}
	}: {
		baseHref: string;
		page: number;
		totalPages: number;
		total: number;
		params?: Record<string, string | undefined>;
	} = $props();

	function pageHref(targetPage: number): string {
		const entries: Array<[string, string]> = [];
		for (const [key, value] of Object.entries(params)) {
			if (value && value.trim().length > 0) {
				entries.push([key, value.trim()]);
			}
		}
		if (targetPage > 1) {
			entries.push(['page', String(targetPage)]);
		}
		if (entries.length === 0) return baseHref;
		const qs = entries
			.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
			.join('&');
		return `${baseHref}?${qs}`;
	}
</script>

{#if total > 0}
	<nav class="pagination" aria-label="Paginación">
		<span>
			Página {page} de {totalPages} · {total}
			{total === 1 ? 'registro' : 'registros'}
		</span>
		{#if totalPages > 1}
			<div class="pagination-links">
				{#if page > 1}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a href={pageHref(page - 1)} class="btn btn-secondary btn-sm">Anterior</a>
				{/if}
				<span class="pagination-current">{page} / {totalPages}</span>
				{#if page < totalPages}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a href={pageHref(page + 1)} class="btn btn-secondary btn-sm">Siguiente</a>
				{/if}
			</div>
		{/if}
	</nav>
{/if}
