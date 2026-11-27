<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Inicio | Backoffice</title>
</svelte:head>

<section class="page-header">
	<h1>Panel de Backoffice</h1>
	<p>Gestión interna de empleados, clientes y herramientas.</p>
</section>

<div class="grid-cards">
	<a href={resolve('/empleados')} class="nav-card">
		<h2>Empleados</h2>
		<p>Alta, edición, baja lógica y herramientas asignadas.</p>
	</a>
	<a href={resolve('/clientes')} class="nav-card">
		<h2>Clientes</h2>
		<p>Administración de clientes, CUIT y datos de contacto.</p>
	</a>
	<a href={resolve('/herramientas')} class="nav-card">
		<h2>Herramientas</h2>
		<p>Inventario, asignaciones a empleados e historial de devoluciones.</p>
	</a>
</div>

<p class="meta-note">Renderizado en servidor (SSR): {data.renderedAt}</p>
