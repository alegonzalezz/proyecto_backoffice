<script lang="ts">
	import { resolve } from '$app/paths';
	import Pagination from '#lib/components/Pagination.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatHorasSemanales } from '#lib/format.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let hayFiltros = $derived(Boolean(data.filtros.q || data.filtros.estado));
</script>

<svelte:head>
	<title>Clientes | Backoffice</title>
</svelte:head>

<section class="page-header">
	<div>
		<h1>Clientes</h1>
		<p>Administración de clientes, CUIT y datos de contacto.</p>
	</div>
	<div class="header-actions">
		<a href={resolve('/clientes/nuevo')} class="btn btn-primary">+ Nuevo cliente</a>
	</div>
</section>

{#if data.eliminado}
	<div class="alert-success" role="status">El cliente fue dado de baja correctamente.</div>
{/if}

{#if data.loadError}
	<div class="alert-error" role="alert">{data.loadError}</div>
{/if}

<form method="GET" action={resolve('/clientes')} class="toolbar">
	<input
		type="search"
		name="q"
		class="input"
		autocomplete="off"
		value={data.filtros.q}
		placeholder="Buscar por razón social, CUIT, contacto o email…"
		aria-label="Buscar clientes"
	/>
	<select name="estado" class="select" aria-label="Filtrar por estado">
		<option value="" selected={data.filtros.estado === ''}>Todos los estados</option>
		<option value="activo" selected={data.filtros.estado === 'activo'}>Activo</option>
		<option value="inactivo" selected={data.filtros.estado === 'inactivo'}>Inactivo</option>
	</select>
	<button type="submit" class="btn btn-secondary">Buscar</button>
	{#if hayFiltros}
		<a href={resolve('/clientes')} class="btn btn-secondary">Limpiar</a>
	{/if}
</form>

{#if data.resultado.items.length === 0}
	<div class="empty-state">
		{#if hayFiltros}
			<h2>Sin resultados</h2>
			<p>No se encontraron clientes que coincidan con los filtros aplicados.</p>
			<a href={resolve('/clientes')} class="btn btn-secondary">Ver todos los clientes</a>
		{:else}
			<h2>Todavía no hay clientes cargados</h2>
			<p>Creá el primer cliente para llevar el registro de CUIT y datos de contacto.</p>
			<a href={resolve('/clientes/nuevo')} class="btn btn-primary">+ Nuevo cliente</a>
		{/if}
	</div>
{:else}
	<div class="table-wrap">
		<table class="data-table">
			<thead>
				<tr>
					<th>Razón social</th>
					<th>CUIT</th>
					<th>Dirección</th>
					<th>Horas sem.</th>
					<th>Contacto</th>
					<th>Estado</th>
					<th>Acciones</th>
				</tr>
			</thead>
			<tbody>
				{#each data.resultado.items as cliente (cliente.id)}
					<tr>
						<td>
							<a href={resolve('/clientes/[id]', { id: cliente.id })} class="link">
								{cliente.razon_social}
							</a>
						</td>
						<td class="mono">{cliente.cuit}</td>
						<td class="cell-muted">{cliente.direccion ?? '—'}</td>
						<td>{formatHorasSemanales(cliente.horas_semanales)}</td>
						<td>
							<div>{cliente.contacto}</div>
							<div class="cell-muted">{cliente.email}</div>
						</td>
						<td><StatusBadge estado={cliente.estado} /></td>
						<td class="cell-actions">
							<a
								href={resolve('/clientes/[id]', { id: cliente.id })}
								class="btn btn-secondary btn-sm"
							>
								Ver
							</a>
							<a
								href={resolve('/clientes/[id]/editar', { id: cliente.id })}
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
		baseHref={resolve('/clientes')}
		page={data.resultado.page}
		totalPages={data.resultado.totalPages}
		total={data.resultado.total}
		params={{ q: data.filtros.q, estado: data.filtros.estado }}
	/>
{/if}
