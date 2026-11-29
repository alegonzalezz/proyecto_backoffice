<script lang="ts">
	import { resolve } from '$app/paths';
	import Pagination from '#lib/components/Pagination.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let hayFiltros = $derived(Boolean(data.filtros.q || data.filtros.estado));
</script>

<svelte:head>
	<title>Herramientas | Backoffice</title>
</svelte:head>

<section class="page-header">
	<div>
		<h1>Herramientas</h1>
		<p>Inventario, asignaciones a empleados e historial de devoluciones.</p>
	</div>
	<div class="header-actions">
		<a href={resolve('/herramientas/nuevo')} class="btn btn-primary">+ Nueva herramienta</a>
	</div>
</section>

{#if data.eliminado}
	<div class="alert-success" role="status">La herramienta fue dada de baja correctamente.</div>
{/if}

{#if data.loadError}
	<div class="alert-error" role="alert">{data.loadError}</div>
{/if}

<form method="GET" action={resolve('/herramientas')} class="toolbar">
	<input
		type="search"
		name="q"
		class="input"
		autocomplete="off"
		value={data.filtros.q}
		placeholder="Buscar por nombre, código/serie o categoría…"
		aria-label="Buscar herramientas"
	/>
	<select name="estado" class="select" aria-label="Filtrar por estado">
		<option value="" selected={data.filtros.estado === ''}>Todos los estados</option>
		<option value="disponible" selected={data.filtros.estado === 'disponible'}>Disponible</option>
		<option value="asignada" selected={data.filtros.estado === 'asignada'}>Asignada</option>
		<option value="mantenimiento" selected={data.filtros.estado === 'mantenimiento'}>
			Mantenimiento
		</option>
		<option value="baja" selected={data.filtros.estado === 'baja'}>Baja</option>
	</select>
	<button type="submit" class="btn btn-secondary">Buscar</button>
	{#if hayFiltros}
		<a href={resolve('/herramientas')} class="btn btn-secondary">Limpiar</a>
	{/if}
</form>

{#if data.resultado.items.length === 0}
	<div class="empty-state">
		{#if hayFiltros}
			<h2>Sin resultados</h2>
			<p>No se encontraron herramientas que coincidan con los filtros aplicados.</p>
			<a href={resolve('/herramientas')} class="btn btn-secondary">Ver todas las herramientas</a>
		{:else}
			<h2>Todavía no hay herramientas cargadas</h2>
			<p>Registrá la primera herramienta para llevar control de inventario y asignaciones.</p>
			<a href={resolve('/herramientas/nuevo')} class="btn btn-primary">+ Nueva herramienta</a>
		{/if}
	</div>
{:else}
	<div class="table-wrap">
		<table class="data-table">
			<thead>
				<tr>
					<th>Nombre</th>
					<th>Código / Serie</th>
					<th>Categoría</th>
					<th>Estado</th>
					<th>Acciones</th>
				</tr>
			</thead>
			<tbody>
				{#each data.resultado.items as herramienta (herramienta.id)}
					<tr>
						<td>
							<a href={resolve('/herramientas/[id]', { id: herramienta.id })} class="link">
								{herramienta.nombre}
							</a>
						</td>
						<td class="mono">{herramienta.codigo_serie}</td>
						<td>{herramienta.categoria}</td>
						<td><StatusBadge estado={herramienta.estado} /></td>
						<td class="cell-actions">
							<a
								href={resolve('/herramientas/[id]', { id: herramienta.id })}
								class="btn btn-secondary btn-sm"
							>
								Ver / Asignar
							</a>
							<a
								href={resolve('/herramientas/[id]/editar', { id: herramienta.id })}
								class="btn btn-secondary btn-sm"
							>
								Editar
							</a>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<Pagination
		baseHref={resolve('/herramientas')}
		page={data.resultado.page}
		totalPages={data.resultado.totalPages}
		total={data.resultado.total}
		params={{ q: data.filtros.q, estado: data.filtros.estado }}
	/>
{/if}
