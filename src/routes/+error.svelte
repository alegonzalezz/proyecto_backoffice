<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>Error {page.status} | Backoffice</title>
</svelte:head>

<div class="empty-state">
	<h2>Error {page.status}</h2>
	<p>{page.error?.message ?? 'Ocurrió un error al cargar esta página.'}</p>
	<a href={resolve('/')} class="btn btn-primary">Volver al inicio</a>
</div>
