<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatDate, formatDateTime } from '#lib/format.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let volverHref = $derived(`${resolve('/citas')}?semana=${encodeURIComponent(data.lunesSemana)}`);

	let estadoForm = $derived({
		estado: form?.values?.estado ?? data.cita.estado,
		comentario_estado: form?.values?.comentario_estado ?? data.cita.comentario_estado ?? '',
		observaciones: form?.values?.observaciones ?? data.cita.observaciones ?? ''
	});
</script>

<svelte:head>
	<title>
		Cita {formatDate(data.cita.fecha)}
		{data.cita.hora_inicio} | Calendario | Backoffice
	</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
	<a href={volverHref}>Citas</a>
	<span>/</span>
	<span>{formatDate(data.cita.fecha)} · {data.cita.hora_inicio}–{data.cita.hora_fin}</span>
</nav>

<section class="page-header">
	<div>
		<h1>{data.cita.cliente?.razon_social ?? 'Cliente dado de baja'}</h1>
		<p>
			{formatDate(data.cita.fecha)} · {data.cita.hora_inicio} a {data.cita.hora_fin} hs
		</p>
	</div>
	<div class="header-actions">
		<a href={resolve('/citas/[id]/editar', { id: data.cita.id })} class="btn btn-primary">
			Editar cita
		</a>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href={volverHref} class="btn btn-secondary">Volver al calendario</a>
	</div>
</section>

{#if data.actualizada}
	<div class="alert-success" role="status">Cita actualizada correctamente.</div>
{/if}
{#if data.estadoActualizado}
	<div class="alert-success" role="status">Estado y notas de la cita actualizados.</div>
{/if}
{#if form?.error}
	<div class="alert-error" role="alert">{form.error}</div>
{/if}

<div class="section-stack">
	<section class="card">
		<h2 class="card-title">Detalle de la cita</h2>
		<dl class="detail-grid">
			<div class="detail-item">
				<dt>Estado</dt>
				<dd><StatusBadge estado={data.cita.estado} /></dd>
			</div>
			<div class="detail-item">
				<dt>Fecha y horario</dt>
				<dd>{formatDate(data.cita.fecha)} · {data.cita.hora_inicio}–{data.cita.hora_fin}</dd>
			</div>
			<div class="detail-item">
				<dt>Cliente</dt>
				<dd>
					{#if data.cita.cliente}
						<a href={resolve('/clientes/[id]', { id: data.cita.cliente.id })} class="link">
							{data.cita.cliente.razon_social}
						</a>
					{:else}
						<span class="cell-muted">Cliente dado de baja</span>
					{/if}
				</dd>
			</div>
			<div class="detail-item">
				<dt>Dirección del cliente</dt>
				<dd>{data.cita.cliente?.direccion ?? '—'}</dd>
			</div>
			<div class="detail-item">
				<dt>Contacto</dt>
				<dd>
					{data.cita.cliente?.contacto ?? '—'}
					{#if data.cita.cliente?.telefono}
						· {data.cita.cliente.telefono}
					{/if}
				</dd>
			</div>
			<div class="detail-item">
				<dt>Última actualización</dt>
				<dd>{formatDateTime(data.cita.updated_at)}</dd>
			</div>
		</dl>

		{#if data.cita.observaciones}
			<div style="margin-top: 1.1rem;">
				<strong
					style="font-size: 0.82rem; text-transform: uppercase; color: var(--color-text-muted);"
				>
					Observaciones
				</strong>
				<p style="margin: 0.25rem 0 0;">{data.cita.observaciones}</p>
			</div>
		{/if}

		{#if data.cita.comentario_estado}
			<div style="margin-top: 1rem;">
				<strong
					style="font-size: 0.82rem; text-transform: uppercase; color: var(--color-text-muted);"
				>
					Comentario de estado
				</strong>
				<p style="margin: 0.25rem 0 0;">{data.cita.comentario_estado}</p>
			</div>
		{/if}
	</section>

	<section class="card">
		<h2 class="card-title">Empleados asignados ({data.cita.empleados.length})</h2>
		{#if data.cita.empleados.length === 0}
			<p class="cell-muted">Sin empleados asignados.</p>
		{:else}
			<div class="table-wrap">
				<table class="data-table">
					<thead>
						<tr>
							<th>Empleado</th>
							<th>Puesto</th>
							<th>Área</th>
							<th>Estado</th>
						</tr>
					</thead>
					<tbody>
						{#each data.cita.empleados as emp (emp.id)}
							<tr>
								<td>
									<a href={resolve('/empleados/[id]', { id: emp.id })} class="link">
										{emp.apellido}, {emp.nombre}
									</a>
								</td>
								<td>{emp.puesto}</td>
								<td>{emp.area}</td>
								<td><StatusBadge estado={emp.estado} /></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>

	<section class="card">
		<h2 class="card-title">Actualizar estado, comentario y observaciones</h2>
		<form method="POST" action="?/cambiarEstado">
			<div class="form-grid">
				<div class="field">
					<label for="estado">Estado *</label>
					<select id="estado" name="estado" class="select" required>
						<option value="pendiente" selected={estadoForm.estado === 'pendiente'}>
							Pendiente
						</option>
						<option value="finalizada" selected={estadoForm.estado === 'finalizada'}>
							Finalizada
						</option>
						<option value="suspendida" selected={estadoForm.estado === 'suspendida'}>
							Suspendida
						</option>
					</select>
					{#if form?.fieldErrors?.estado}
						<p class="field-error">{form.fieldErrors.estado[0]}</p>
					{/if}
				</div>

				<div class="field field-full">
					<label for="comentario_estado">
						Comentario de estado (opcional en finalizada · obligatorio si es suspendida)
					</label>
					<textarea
						id="comentario_estado"
						name="comentario_estado"
						class="textarea"
						maxlength="500"
						placeholder="Ej: Motivo de la suspensión o comentario de cierre..."
						>{estadoForm.comentario_estado}</textarea
					>
					{#if form?.fieldErrors?.comentario_estado}
						<p class="field-error">{form.fieldErrors.comentario_estado[0]}</p>
					{/if}
				</div>

				<div class="field field-full">
					<label for="observaciones">Observaciones de lo realizado (máx. 100 caracteres)</label>
					<input
						id="observaciones"
						name="observaciones"
						type="text"
						class="input"
						maxlength="100"
						placeholder="Resumen breve de lo que se hizo en la visita..."
						value={estadoForm.observaciones}
					/>
					<span class="field-hint">Máximo 100 caracteres.</span>
					{#if form?.fieldErrors?.observaciones}
						<p class="field-error">{form.fieldErrors.observaciones[0]}</p>
					{/if}
				</div>
			</div>

			<div class="form-actions">
				<button type="submit" class="btn btn-primary">Guardar estado</button>
			</div>
		</form>
	</section>

	<section class="card">
		<h2 class="card-title">Baja lógica</h2>
		<p class="cell-muted">
			La cita dejará de aparecer en el calendario semanal y liberará el horario de los empleados.
		</p>
		<ConfirmDelete
			action="?/eliminar"
			triggerLabel="Eliminar cita"
			confirmTitle="¿Confirmás dar de baja esta cita?"
			confirmMessage="Se quitará del calendario semanal (baja lógica)."
			confirmButtonLabel="Sí, eliminar cita"
		/>
	</section>
</div>
