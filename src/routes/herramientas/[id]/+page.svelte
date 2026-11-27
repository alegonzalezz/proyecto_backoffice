<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatDate, formatDateTime, todayBuenosAiresInput } from '#lib/format.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let hoy = todayBuenosAiresInput();
</script>

<svelte:head>
	<title>{data.herramienta.nombre} | Herramientas | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/herramientas')}>Herramientas</a>
	<span>/</span>
	<span>{data.herramienta.nombre}</span>
</nav>

<section class="page-header">
	<div>
		<h1>{data.herramienta.nombre}</h1>
		<p class="mono">{data.herramienta.codigo_serie} · {data.herramienta.categoria}</p>
	</div>
	<div class="header-actions">
		<a
			href={resolve('/herramientas/[id]/editar', { id: data.herramienta.id })}
			class="btn btn-primary"
		>
			Editar
		</a>
		<a href={resolve('/herramientas')} class="btn btn-secondary">Volver al listado</a>
	</div>
</section>

{#if data.creado}
	<div class="alert-success" role="status">Herramienta creada correctamente.</div>
{/if}
{#if data.actualizado}
	<div class="alert-success" role="status">Cambios guardados correctamente.</div>
{/if}
{#if data.asignada}
	<div class="alert-success" role="status">Herramienta asignada correctamente.</div>
{/if}
{#if data.devuelta}
	<div class="alert-success" role="status">
		Devolución registrada. La herramienta está disponible.
	</div>
{/if}
{#if form?.error}
	<div class="alert-error" role="alert">{form.error}</div>
{/if}

<div class="section-stack">
	<section class="card">
		<h2 class="card-title">Datos de la herramienta</h2>
		<dl class="detail-grid">
			<div class="detail-item">
				<dt>Estado</dt>
				<dd><StatusBadge estado={data.herramienta.estado} /></dd>
			</div>
			<div class="detail-item">
				<dt>Código / Serie</dt>
				<dd class="mono">{data.herramienta.codigo_serie}</dd>
			</div>
			<div class="detail-item">
				<dt>Categoría</dt>
				<dd>{data.herramienta.categoria}</dd>
			</div>
			<div class="detail-item">
				<dt>Última actualización</dt>
				<dd>{formatDateTime(data.herramienta.updated_at)}</dd>
			</div>
		</dl>
	</section>

	{#if data.asignacionActiva}
		<section class="card">
			<h2 class="card-title">Asignación activa</h2>
			<dl class="detail-grid">
				<div class="detail-item">
					<dt>Empleado responsable</dt>
					<dd>
						{#if data.asignacionActiva.empleado}
							<a
								href={resolve('/empleados/[id]', { id: data.asignacionActiva.empleado.id })}
								class="link"
							>
								{data.asignacionActiva.empleado.apellido}, {data.asignacionActiva.empleado.nombre}
							</a>
						{:else}
							<span class="cell-muted">Empleado dado de baja</span>
						{/if}
					</dd>
				</div>
				<div class="detail-item">
					<dt>Fecha de entrega</dt>
					<dd>{formatDate(data.asignacionActiva.fecha_entrega)}</dd>
				</div>
				<div class="detail-item">
					<dt>Observaciones de entrega</dt>
					<dd>{data.asignacionActiva.observaciones ?? '—'}</dd>
				</div>
			</dl>

			<form method="POST" action="?/devolver" style="margin-top: 1.25rem;">
				<input type="hidden" name="asignacion_id" value={data.asignacionActiva.id} />
				<div class="form-grid">
					<div class="field">
						<label for="fecha_devolucion">Fecha de devolución *</label>
						<input
							id="fecha_devolucion"
							name="fecha_devolucion"
							type="date"
							class="input"
							required
							min={data.asignacionActiva.fecha_entrega}
							value={form?.values && 'fecha_devolucion' in form.values
								? form.values.fecha_devolucion
								: hoy}
						/>
						{#if form?.fieldErrors?.fecha_devolucion}
							<p class="field-error">{form.fieldErrors.fecha_devolucion[0]}</p>
						{/if}
					</div>
					<div class="field">
						<label for="obs_devolucion">Observaciones (opcional)</label>
						<input
							id="obs_devolucion"
							name="observaciones"
							type="text"
							class="input"
							placeholder="Ej: Devuelta en buen estado"
							value={form?.values && 'observaciones' in form.values
								? form.values.observaciones
								: (data.asignacionActiva.observaciones ?? '')}
						/>
					</div>
				</div>
				<div class="form-actions">
					<button type="submit" class="btn btn-primary">Registrar devolución</button>
				</div>
			</form>
		</section>
	{:else if data.herramienta.estado === 'disponible'}
		<section class="card">
			<h2 class="card-title">Asignar herramienta a un empleado</h2>
			{#if data.empleadosDisponibles.length === 0}
				<p class="cell-muted">
					No hay empleados activos disponibles para asignar esta herramienta.
				</p>
			{:else}
				<form method="POST" action="?/asignar">
					<div class="form-grid">
						<div class="field">
							<label for="empleado_id">Empleado *</label>
							<select id="empleado_id" name="empleado_id" class="select" required>
								<option value="">Seleccioná un empleado...</option>
								{#each data.empleadosDisponibles as emp (emp.id)}
									<option
										value={emp.id}
										selected={form?.values && 'empleado_id' in form.values
											? form.values.empleado_id === emp.id
											: false}
									>
										{emp.apellido}, {emp.nombre} ({emp.area})
									</option>
								{/each}
							</select>
							{#if form?.fieldErrors?.empleado_id}
								<p class="field-error">{form.fieldErrors.empleado_id[0]}</p>
							{/if}
						</div>

						<div class="field">
							<label for="fecha_entrega">Fecha de entrega *</label>
							<input
								id="fecha_entrega"
								name="fecha_entrega"
								type="date"
								class="input"
								required
								value={form?.values && 'fecha_entrega' in form.values
									? form.values.fecha_entrega
									: hoy}
							/>
							{#if form?.fieldErrors?.fecha_entrega}
								<p class="field-error">{form.fieldErrors.fecha_entrega[0]}</p>
							{/if}
						</div>

						<div class="field field-full">
							<label for="observaciones">Observaciones (opcional)</label>
							<input
								id="observaciones"
								name="observaciones"
								type="text"
								class="input"
								placeholder="Ej: Incluye cargador, funda o accesorios"
								value={form?.values && 'observaciones' in form.values
									? form.values.observaciones
									: ''}
							/>
						</div>
					</div>

					<div class="form-actions">
						<button type="submit" class="btn btn-primary">Asignar herramienta</button>
					</div>
				</form>
			{/if}
		</section>
	{:else}
		<section class="card">
			<h2 class="card-title">Asignación no disponible</h2>
			<p class="cell-muted">
				Esta herramienta se encuentra en estado <strong>{data.herramienta.estado}</strong>. Para
				asignarla, primero cambiá su estado a <strong>Disponible</strong> desde Editar.
			</p>
		</section>
	{/if}

	<section class="card">
		<h2 class="card-title">Historial de asignaciones ({data.historial.length})</h2>
		{#if data.historial.length === 0}
			<p class="cell-muted">Esta herramienta todavía no tuvo asignaciones registradas.</p>
		{:else}
			<div class="table-wrap">
				<table class="data-table">
					<thead>
						<tr>
							<th>Empleado</th>
							<th>Entrega</th>
							<th>Devolución</th>
							<th>Estado</th>
							<th>Observaciones</th>
						</tr>
					</thead>
					<tbody>
						{#each data.historial as asig (asig.id)}
							<tr>
								<td>
									{#if asig.empleado}
										<a href={resolve('/empleados/[id]', { id: asig.empleado.id })} class="link">
											{asig.empleado.apellido}, {asig.empleado.nombre}
										</a>
									{:else}
										<span class="cell-muted">Empleado dado de baja</span>
									{/if}
								</td>
								<td>{formatDate(asig.fecha_entrega)}</td>
								<td>{asig.fecha_devolucion ? formatDate(asig.fecha_devolucion) : '—'}</td>
								<td>
									{#if asig.fecha_devolucion === null}
										<span class="badge badge-info">En uso</span>
									{:else}
										<span class="badge badge-neutral">Devuelta</span>
									{/if}
								</td>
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
			La herramienta dejará de figurar en los listados activos, conservando su historial.
		</p>
		<ConfirmDelete
			action="?/eliminar"
			triggerLabel="Dar de baja herramienta"
			confirmTitle={`¿Confirmás dar de baja ${data.herramienta.nombre}?`}
			confirmMessage="Si está asignada a un empleado, primero debés registrar la devolución."
			confirmButtonLabel="Sí, dar de baja"
		/>
	</section>
</div>
