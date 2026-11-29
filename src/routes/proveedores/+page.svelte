<script lang="ts">
	import { resolve } from '$app/paths';
	import Pagination from '#lib/components/Pagination.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let hayFiltros = $derived(
		Boolean(data.filtros.q || data.filtros.rubro || data.filtros.envio || data.filtros.estado)
	);
</script>

<svelte:head>
	<title>Proveedores | Backoffice</title>
</svelte:head>

<section class="page-header">
	<div>
		<h1>Proveedores</h1>
		<p>Directorio por rubro, qué vende, zona, envío en el día y datos para transferencia.</p>
	</div>
	<div class="header-actions">
		<a href={resolve('/proveedores/nuevo')} class="btn btn-primary">+ Nuevo proveedor</a>
	</div>
</section>

{#if data.eliminado}
	<div class="alert-success" role="status" aria-live="polite">
		El proveedor fue dado de baja correctamente.
	</div>
{/if}

{#if data.loadError}
	<div class="alert-error" role="alert" aria-live="polite">{data.loadError}</div>
{/if}

<form method="GET" action={resolve('/proveedores')} class="toolbar">
	<input
		type="search"
		name="q"
		class="input"
		autocomplete="off"
		value={data.filtros.q}
		placeholder="Buscar por producto que vende, nombre, rubro o zona…"
		aria-label="Buscar proveedores"
	/>
	<select name="rubro" class="select" aria-label="Filtrar por rubro">
		<option value="" selected={data.filtros.rubro === ''}>Todos los rubros</option>
		{#each data.rubros as r (r)}
			<option value={r} selected={data.filtros.rubro === r}>{r}</option>
		{/each}
	</select>
	<select name="envio" class="select" aria-label="Filtrar por envío en el día">
		<option value="" selected={data.filtros.envio === ''}>Envío: todos</option>
		<option value="1" selected={data.filtros.envio === '1'}>Solo envío en el día</option>
	</select>
	<select name="estado" class="select" aria-label="Filtrar por estado">
		<option value="" selected={data.filtros.estado === ''}>Todos los estados</option>
		<option value="activo" selected={data.filtros.estado === 'activo'}>Activo</option>
		<option value="inactivo" selected={data.filtros.estado === 'inactivo'}>Inactivo</option>
	</select>
	<button type="submit" class="btn btn-secondary">Buscar</button>
	{#if hayFiltros}
		<a href={resolve('/proveedores')} class="btn btn-secondary">Limpiar</a>
	{/if}
</form>

{#if data.resultado.items.length === 0}
	<div class="empty-state">
		{#if hayFiltros}
			<h2>Sin resultados</h2>
			<p>No se encontraron proveedores que coincidan con los filtros aplicados.</p>
			<a href={resolve('/proveedores')} class="btn btn-secondary">Ver todos los proveedores</a>
		{:else}
			<h2>Todavía no hay proveedores cargados</h2>
			<p>
				Agregá tus proveedores con qué venden, zona, envío en el día y CBU/CVU para compras rápidas.
			</p>
			<a href={resolve('/proveedores/nuevo')} class="btn btn-primary">+ Nuevo proveedor</a>
		{/if}
	</div>
{:else}
	<div class="table-wrap">
		<table class="data-table">
			<thead>
				<tr>
					<th>Proveedor</th>
					<th>Qué vende</th>
					<th>Zona</th>
					<th>Envío en el día</th>
					<th>Contacto</th>
					<th>Estado</th>
					<th>Acciones</th>
				</tr>
			</thead>
			<tbody>
				{#each data.resultado.items as prov (prov.id)}
					<tr>
						<td>
							<a href={resolve('/proveedores/[id]', { id: prov.id })} class="link">
								{prov.razon_social}
							</a>
							<div class="cell-muted">{prov.rubro}</div>
						</td>
						<td>
							<div class="truncate-2" title={prov.que_vende}>{prov.que_vende}</div>
						</td>
						<td>{prov.zona}</td>
						<td>
							{#if prov.envio_en_el_dia}
								<span class="badge badge-success">Sí, en el día</span>
							{:else}
								<span class="badge badge-neutral">No</span>
							{/if}
						</td>
						<td>
							<div>{prov.telefono ?? '—'}</div>
							{#if prov.contacto || prov.email}
								<div class="cell-muted">{prov.contacto ?? prov.email}</div>
							{/if}
						</td>
						<td><StatusBadge estado={prov.estado} /></td>
						<td class="cell-actions">
							<a
								href={resolve('/proveedores/[id]', { id: prov.id })}
								class="btn btn-secondary btn-sm"
							>
								Ver
							</a>
							<a
								href={resolve('/proveedores/[id]/editar', { id: prov.id })}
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
		baseHref={resolve('/proveedores')}
		page={data.resultado.page}
		totalPages={data.resultado.totalPages}
		total={data.resultado.total}
		params={{
			q: data.filtros.q,
			rubro: data.filtros.rubro,
			envio: data.filtros.envio,
			estado: data.filtros.estado
		}}
	/>
{/if}
