<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Inicio | Backoffice</title>
</svelte:head>

<section class="hero-band">
	<div class="hero-band-copy">
		<span class="eyebrow">Panel operativo</span>
		<h1>Backoffice interno</h1>
		<p>Agenda semanal de cuadrillas, personal, clientes e inventario de herramientas.</p>
	</div>
	<div class="header-actions">
		<a href={resolve('/citas/nueva')} class="btn btn-primary">+ Nueva cita</a>
		<a href={resolve('/citas')} class="btn btn-secondary">Ver calendario</a>
	</div>
</section>

{#if data.dbError}
	<div class="alert-error" role="alert" aria-live="polite">
		{data.dbError}
	</div>
{/if}

<div class="grid-cards">
	<a href={resolve('/citas')} class="nav-card nav-card-featured">
		<div class="card-top">
			<span class="card-kicker">Agenda semanal</span>
			{#if data.resumen?.citasSemana}
				<span class="stat-badge stat-badge-indigo">{data.resumen.citasSemana.total}</span>
			{/if}
		</div>
		<h2>Calendario de citas</h2>
		<p>
			{#if data.resumen?.citasSemana}
				<strong class="tnum">{data.resumen.citasSemana.pendientes}</strong>
				{data.resumen.citasSemana.pendientes === 1 ? 'pendiente' : 'pendientes'} en la semana actual
			{:else}
				Visitas a clientes por cuadrilla en bloques de 30 minutos.
			{/if}
		</p>
	</a>

	<a href={resolve('/empleados')} class="nav-card">
		<div class="card-top">
			<span class="card-kicker">Personal</span>
			{#if data.resumen}
				<span class="stat-badge">{data.resumen.empleados}</span>
			{/if}
		</div>
		<h2>Empleados</h2>
		<p>Alta, edición, salarios en ARS, baja lógica y herramientas asignadas.</p>
	</a>

	<a href={resolve('/clientes')} class="nav-card">
		<div class="card-top">
			<span class="card-kicker">Cartera</span>
			{#if data.resumen}
				<span class="stat-badge">{data.resumen.clientes}</span>
			{/if}
		</div>
		<h2>Clientes</h2>
		<p>Razón social, CUIT, dirección, horas semanales y datos de contacto.</p>
	</a>

	<a href={resolve('/herramientas')} class="nav-card">
		<div class="card-top">
			<span class="card-kicker">Inventario</span>
			{#if data.resumen}
				<span class="stat-badge">{data.resumen.herramientas}</span>
			{/if}
		</div>
		<h2>Herramientas</h2>
		<p>
			{#if data.resumen}
				<strong class="tnum">{data.resumen.herramientasDisponibles}</strong> disponibles ·
				<strong class="tnum">{data.resumen.herramientasAsignadas}</strong> asignadas
			{:else}
				Stock, asignaciones a empleados e historial de devoluciones.
			{/if}
		</p>
	</a>

	<a href={resolve('/proveedores')} class="nav-card">
		<div class="card-top">
			<span class="card-kicker">Compras</span>
			{#if data.resumen?.proveedores}
				<span class="stat-badge">{data.resumen.proveedores.total}</span>
			{/if}
		</div>
		<h2>Proveedores</h2>
		<p>
			{#if data.resumen?.proveedores}
				<strong class="tnum">{data.resumen.proveedores.envioDia}</strong> con envío en el día · zonas,
				contacto y CBU/CVU
			{:else}
				Qué vende cada proveedor, zona, envío en el día y datos para transferir.
			{/if}
		</p>
	</a>
</div>

<p class="meta-note tnum">Actualizado en servidor (SSR): {data.renderedAt}</p>
