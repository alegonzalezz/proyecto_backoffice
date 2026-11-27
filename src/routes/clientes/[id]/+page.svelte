<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatDateTime, formatHorasSemanales } from '#lib/format.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>{data.cliente.razon_social} | Clientes | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/clientes')}>Clientes</a>
	<span>/</span>
	<span>{data.cliente.razon_social}</span>
</nav>

<section class="page-header">
	<div>
		<h1>{data.cliente.razon_social}</h1>
		<p class="mono">CUIT {data.cliente.cuit}</p>
	</div>
	<div class="header-actions">
		<a href={resolve('/clientes/[id]/editar', { id: data.cliente.id })} class="btn btn-primary">
			Editar
		</a>
		<a href={resolve('/clientes')} class="btn btn-secondary">Volver al listado</a>
	</div>
</section>

{#if data.creado}
	<div class="alert-success" role="status">Cliente creado correctamente.</div>
{/if}
{#if data.actualizado}
	<div class="alert-success" role="status">Cambios guardados correctamente.</div>
{/if}
{#if form?.error}
	<div class="alert-error" role="alert">{form.error}</div>
{/if}

<div class="section-stack">
	<section class="card">
		<h2 class="card-title">Datos del cliente</h2>
		<dl class="detail-grid">
			<div class="detail-item">
				<dt>Estado</dt>
				<dd><StatusBadge estado={data.cliente.estado} /></dd>
			</div>
			<div class="detail-item">
				<dt>CUIT</dt>
				<dd class="mono">{data.cliente.cuit}</dd>
			</div>
			<div class="detail-item">
				<dt>Contacto</dt>
				<dd>{data.cliente.contacto}</dd>
			</div>
			<div class="detail-item">
				<dt>Email</dt>
				<dd>{data.cliente.email}</dd>
			</div>
			<div class="detail-item">
				<dt>Teléfono</dt>
				<dd>{data.cliente.telefono ?? '—'}</dd>
			</div>
			<div class="detail-item">
				<dt>Dirección</dt>
				<dd>{data.cliente.direccion ?? '—'}</dd>
			</div>
			<div class="detail-item">
				<dt>Horas semanales a cumplir</dt>
				<dd>{formatHorasSemanales(data.cliente.horas_semanales)}</dd>
			</div>
			<div class="detail-item">
				<dt>Fecha de alta</dt>
				<dd>{formatDateTime(data.cliente.created_at)}</dd>
			</div>
			<div class="detail-item">
				<dt>Última actualización</dt>
				<dd>{formatDateTime(data.cliente.updated_at)}</dd>
			</div>
		</dl>
	</section>

	<section class="card">
		<h2 class="card-title">Baja lógica</h2>
		<p class="cell-muted">El cliente dejará de aparecer en los listados activos.</p>
		<ConfirmDelete
			action="?/eliminar"
			triggerLabel="Dar de baja cliente"
			confirmTitle={`¿Confirmás dar de baja a ${data.cliente.razon_social}?`}
			confirmMessage="El registro quedará marcado como dado de baja en la base de datos."
			confirmButtonLabel="Sí, dar de baja"
		/>
	</section>
</div>
