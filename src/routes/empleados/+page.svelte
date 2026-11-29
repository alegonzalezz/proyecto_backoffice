<script lang="ts">
	import { resolve } from '$app/paths';
	import Pagination from '#lib/components/Pagination.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatARS, formatDate } from '#lib/format.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let hayFiltros = $derived(Boolean(data.filtros.q || data.filtros.estado));
</script>

<svelte:head>
	<title>Empleados | Backoffice</title>
</svelte:head>

<section class="page-header">
	<div>
		<h1>Empleados</h1>
		<p>Listado, búsqueda y administración de personal.</p>
	</div>
	<div class="header-actions">
		<a href={resolve('/empleados/nuevo')} class="btn btn-primary">+ Nuevo empleado</a>
	</div>
</section>

{#if data.eliminado}
	<div class="alert-success" role="status">El empleado fue dado de baja correctamente.</div>
{/if}

{#if data.loadError}
	<div class="alert-error" role="alert">{data.loadError}</div>
{/if}

<form method="GET" action={resolve('/empleados')} class="toolbar">
	<input
		type="search"
		name="q"
		class="input"
		autocomplete="off"
		value={data.filtros.q}
		placeholder="Buscar por nombre, apellido, email, puesto o área…"
		aria-label="Buscar empleados"
	/>
	<select name="estado" class="select" aria-label="Filtrar por estado">
		<option value="" selected={data.filtros.estado === ''}>Todos los estados</option>
		<option value="activo" selected={data.filtros.estado === 'activo'}>Activo</option>
		<option value="licencia" selected={data.filtros.estado === 'licencia'}>Licencia</option>
		<option value="inactivo" selected={data.filtros.estado === 'inactivo'}>Inactivo</option>
	</select>
	<button type="submit" class="btn btn-secondary">Buscar</button>
	{#if hayFiltros}
		<a href={resolve('/empleados')} class="btn btn-secondary">Limpiar</a>
	{/if}
</form>

{#if data.resultado.items.length === 0}
	<div class="empty-state">
		{#if hayFiltros}
			<h2>Sin resultados</h2>
			<p>No se encontraron empleados que coincidan con los filtros aplicados.</p>
			<a href={resolve('/empleados')} class="btn btn-secondary">Ver todos los empleados</a>
		{:else}
			<h2>Todavía no hay empleados cargados</h2>
			<p>Creá el primer empleado para comenzar a gestionar el equipo y asignar herramientas.</p>
			<a href={resolve('/empleados/nuevo')} class="btn btn-primary">+ Nuevo empleado</a>
		{/if}
	</div>
{:else}
	<div class="table-wrap">
		<table class="data-table">
			<thead>
				<tr>
					<th>Nombre y apellido</th>
					<th>Email</th>
					<th>Puesto</th>
					<th>Área</th>
					<th>Salario (ARS)</th>
					<th>Ingreso</th>
					<th>Estado</th>
					<th>Acciones</th>
				</tr>
			</thead>
			<tbody>
				{#each data.resultado.items as empleado (empleado.id)}
					<tr>
						<td>
							<a href={resolve('/empleados/[id]', { id: empleado.id })} class="link">
								{empleado.apellido}, {empleado.nombre}
							</a>
						</td>
						<td class="cell-muted">{empleado.email}</td>
						<td>{empleado.puesto}</td>
						<td>{empleado.area}</td>
						<td class="mono">{formatARS(empleado.salario)}</td>
						<td>{formatDate(empleado.fecha_ingreso)}</td>
						<td><StatusBadge estado={empleado.estado} /></td>
						<td class="cell-actions">
							<a
								href={resolve('/empleados/[id]', { id: empleado.id })}
								class="btn btn-secondary btn-sm"
							>
								Ver
							</a>
							<a
								href={resolve('/empleados/[id]/editar', { id: empleado.id })}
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
		baseHref={resolve('/empleados')}
		page={data.resultado.page}
		totalPages={data.resultado.totalPages}
		total={data.resultado.total}
		params={{ q: data.filtros.q, estado: data.filtros.estado }}
	/>
{/if}
