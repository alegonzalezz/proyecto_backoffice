<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Inicio | Backoffice</title>
</svelte:head>

<section class="page-header">
	<div>
		<h1>Panel de Backoffice</h1>
		<p>Gestión interna de citas, empleados, clientes y herramientas.</p>
	</div>
</section>

{#if data.dbError}
	<div class="alert-error" role="alert">
		{data.dbError}
	</div>
{/if}

<div class="grid-cards">
	<a href={resolve('/citas')} class="nav-card">
		<div class="card-top">
			<h2>Calendario de citas</h2>
			{#if data.resumen?.citasSemana}
				<span class="stat-badge">{data.resumen.citasSemana.total}</span>
			{/if}
		</div>
		<p>
			{#if data.resumen?.citasSemana}
				Esta semana · {data.resumen.citasSemana.pendientes}
				{data.resumen.citasSemana.pendientes === 1 ? 'pendiente' : 'pendientes'}
			{:else}
				Agenda semanal de visitas a clientes por cuadrilla (bloques de 30 min).
			{/if}
		</p>
	</a>
	<a href={resolve('/empleados')} class="nav-card">
		<div class="card-top">
			<h2>Empleados</h2>
			{#if data.resumen}
				<span class="stat-badge">{data.resumen.empleados}</span>
			{/if}
		</div>
		<p>Alta, edición, baja lógica y herramientas asignadas.</p>
	</a>
	<a href={resolve('/clientes')} class="nav-card">
		<div class="card-top">
			<h2>Clientes</h2>
			{#if data.resumen}
				<span class="stat-badge">{data.resumen.clientes}</span>
			{/if}
		</div>
		<p>Administración de clientes, CUIT y datos de contacto.</p>
	</a>
	<a href={resolve('/herramientas')} class="nav-card">
		<div class="card-top">
			<h2>Herramientas</h2>
			{#if data.resumen}
				<span class="stat-badge">{data.resumen.herramientas}</span>
			{/if}
		</div>
		<p>
			{#if data.resumen}
				{data.resumen.herramientasDisponibles} disponibles · {data.resumen.herramientasAsignadas}
				asignadas
			{:else}
				Inventario, asignaciones a empleados e historial de devoluciones.
			{/if}
		</p>
	</a>
</div>

<p class="meta-note">Renderizado en servidor (SSR): {data.renderedAt}</p>
