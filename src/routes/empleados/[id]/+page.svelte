<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatARS, formatDate, formatDateTime, todayBuenosAiresInput } from '#lib/format.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let hoy = todayBuenosAiresInput();
</script>

<svelte:head>
	<title>{data.empleado.nombre} {data.empleado.apellido} | Empleados | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/empleados')}>Empleados</a>
	<span>/</span>
	<span>{data.empleado.nombre} {data.empleado.apellido}</span>
</nav>

<section class="page-header">
	<div>
		<h1>{data.empleado.nombre} {data.empleado.apellido}</h1>
		<p>{data.empleado.puesto} · {data.empleado.area}</p>
	</div>
	<div class="header-actions">
		<a href={resolve('/empleados/[id]/editar', { id: data.empleado.id })} class="btn btn-primary">
			Editar
		</a>
		<a href={resolve('/empleados')} class="btn btn-secondary">Volver al listado</a>
	</div>
</section>

{#if data.creado}
	<div class="alert-success" role="status">Empleado creado correctamente.</div>
{/if}
{#if data.actualizado}
	<div class="alert-success" role="status">Cambios guardados correctamente.</div>
{/if}
{#if data.devuelta}
	<div class="alert-success" role="status">Devolución de herramienta registrada correctamente.</div>
{/if}
{#if form?.error}
	<div class="alert-error" role="alert">{form.error}</div>
{/if}

<div class="section-stack">
	<section class="card">
		<h2 class="card-title">Datos del empleado</h2>
		<dl class="detail-grid">
			<div class="detail-item">
				<dt>Estado</dt>
				<dd><StatusBadge estado={data.empleado.estado} /></dd>
			</div>
			<div class="detail-item">
				<dt>Email</dt>
				<dd>{data.empleado.email}</dd>
			</div>
			<div class="detail-item">
				<dt>Puesto</dt>
				<dd>{data.empleado.puesto}</dd>
			</div>
			<div class="detail-item">
				<dt>Área</dt>
				<dd>{data.empleado.area}</dd>
			</div>
			<div class="detail-item">
				<dt>Salario mensual (ARS)</dt>
				<dd class="mono">{formatARS(data.empleado.salario)}</dd>
			</div>
			<div class="detail-item">
				<dt>Fecha de ingreso</dt>
				<dd>{formatDate(data.empleado.fecha_ingreso)}</dd>
			</div>
			<div class="detail-item">
				<dt>Última actualización</dt>
				<dd>{formatDateTime(data.empleado.updated_at)}</dd>
			</div>
		</dl>
	</section>

	<section class="card">
		<h2 class="card-title">
			Herramientas asignadas actualmente ({data.asignacionesActivas.length})
		</h2>

		{#if data.asignacionesActivas.length === 0}
			<p class="cell-muted">Este empleado no tiene herramientas asignadas actualmente.</p>
		{:else}
			<div class="table-wrap">
				<table class="data-table">
					<thead>
						<tr>
							<th>Herramienta</th>
							<th>Código/Serie</th>
							<th>Fecha de entrega</th>
							<th>Observaciones</th>
							<th>Devolución</th>
						</tr>
					</thead>
					<tbody>
						{#each data.asignacionesActivas as asig (asig.id)}
							<tr>
								<td>
									{#if asig.herramienta}
										<a
											href={resolve('/herramientas/[id]', { id: asig.herramienta.id })}
											class="link"
										>
											{asig.herramienta.nombre}
										</a>
									{:else}
										<span class="cell-muted">Herramienta dada de baja</span>
									{/if}
								</td>
								<td class="mono">{asig.herramienta?.codigo_serie ?? '—'}</td>
								<td>{formatDate(asig.fecha_entrega)}</td>
								<td class="cell-muted">{asig.observaciones ?? '—'}</td>
								<td>
									<form method="POST" action="?/devolver" class="cell-actions">
										<input type="hidden" name="asignacion_id" value={asig.id} />
										<input type="hidden" name="fecha_devolucion" value={hoy} />
										<button type="submit" class="btn btn-secondary btn-sm">
											Registrar devolución
										</button>
									</form>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>

	<section class="card">
		<h2 class="card-title">
			Historial de devoluciones ({data.historialAsignaciones.length})
		</h2>

		{#if data.historialAsignaciones.length === 0}
			<p class="cell-muted">No hay devoluciones registradas para este empleado.</p>
		{:else}
			<div class="table-wrap">
				<table class="data-table">
					<thead>
						<tr>
							<th>Herramienta</th>
							<th>Código/Serie</th>
							<th>Entrega</th>
							<th>Devolución</th>
							<th>Observaciones</th>
						</tr>
					</thead>
					<tbody>
						{#each data.historialAsignaciones as asig (asig.id)}
							<tr>
								<td>
									{#if asig.herramienta}
										<a
											href={resolve('/herramientas/[id]', { id: asig.herramienta.id })}
											class="link"
										>
											{asig.herramienta.nombre}
										</a>
									{:else}
										<span class="cell-muted">Herramienta dada de baja</span>
									{/if}
								</td>
								<td class="mono">{asig.herramienta?.codigo_serie ?? '—'}</td>
								<td>{formatDate(asig.fecha_entrega)}</td>
								<td>{formatDate(asig.fecha_devolucion)}</td>
								<td class="cell-muted">{asig.observaciones ?? '—'}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>

	<section class="card">
		<h2 class="card-title">Baja lógica</h2>
		<p class="cell-muted">
			El empleado dejará de figurar en los listados activos, conservando su historial de
			asignaciones.
		</p>
		<ConfirmDelete
			action="?/eliminar"
			triggerLabel="Dar de baja empleado"
			confirmTitle={`¿Confirmás dar de baja a ${data.empleado.nombre} ${data.empleado.apellido}?`}
			confirmMessage="No podrá darse de baja si todavía tiene herramientas asignadas sin devolver."
			confirmButtonLabel="Sí, dar de baja"
		/>
	</section>
</div>
