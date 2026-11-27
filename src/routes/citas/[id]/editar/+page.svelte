<script lang="ts">
	import { resolve } from '$app/paths';
	import { END_TIME_OPTIONS, START_TIME_OPTIONS } from '#lib/calendar.ts';
	import { formatDate } from '#lib/format.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let values = $derived({
		cliente_id: form?.values?.cliente_id ?? data.cita.cliente_id,
		fecha: form?.values?.fecha ?? data.cita.fecha,
		hora_inicio: form?.values?.hora_inicio ?? data.cita.hora_inicio,
		hora_fin: form?.values?.hora_fin ?? data.cita.hora_fin,
		estado: form?.values?.estado ?? data.cita.estado,
		comentario_estado: form?.values?.comentario_estado ?? data.cita.comentario_estado ?? '',
		observaciones: form?.values?.observaciones ?? data.cita.observaciones ?? ''
	});

	let selectedEmpleados = $derived(
		form?.values
			? new Set((form.values.empleado_ids_csv ?? '').split(',').filter(Boolean))
			: new Set(data.cita.empleados.map((e) => e.id))
	);
</script>

<svelte:head>
	<title>Editar cita | Calendario | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/citas')}>Citas</a>
	<span>/</span>
	<a href={resolve('/citas/[id]', { id: data.cita.id })}>
		{formatDate(data.cita.fecha)} · {data.cita.hora_inicio}
	</a>
	<span>/</span>
	<span>Editar</span>
</nav>

<section class="page-header">
	<div>
		<h1>Editar cita</h1>
		<p>Reprogramá horario, modificá la cuadrilla o actualizá estado y observaciones.</p>
	</div>
</section>

{#if form?.error}
	<div class="alert-error" role="alert">{form.error}</div>
{/if}

<form method="POST" class="card">
	<div class="form-grid">
		<div class="field field-full">
			<label for="cliente_id">Cliente *</label>
			<select id="cliente_id" name="cliente_id" class="select" required>
				{#each data.clientes as cli (cli.id)}
					<option value={cli.id} selected={values.cliente_id === cli.id}>
						{cli.razon_social} ({cli.cuit})
					</option>
				{/each}
			</select>
			{#if form?.fieldErrors?.cliente_id}
				<p class="field-error">{form.fieldErrors.cliente_id[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="fecha">Fecha *</label>
			<input id="fecha" name="fecha" type="date" class="input" required value={values.fecha} />
			{#if form?.fieldErrors?.fecha}
				<p class="field-error">{form.fieldErrors.fecha[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="hora_inicio">Hora de inicio *</label>
			<select id="hora_inicio" name="hora_inicio" class="select" required>
				{#each START_TIME_OPTIONS as slot (slot)}
					<option value={slot} selected={values.hora_inicio === slot}>{slot}</option>
				{/each}
			</select>
			{#if form?.fieldErrors?.hora_inicio}
				<p class="field-error">{form.fieldErrors.hora_inicio[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="hora_fin">Hora de fin *</label>
			<select id="hora_fin" name="hora_fin" class="select" required>
				{#each END_TIME_OPTIONS as slot (slot)}
					<option value={slot} selected={values.hora_fin === slot}>{slot}</option>
				{/each}
			</select>
			{#if form?.fieldErrors?.hora_fin}
				<p class="field-error">{form.fieldErrors.hora_fin[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="estado">Estado *</label>
			<select id="estado" name="estado" class="select" required>
				<option value="pendiente" selected={values.estado === 'pendiente'}>Pendiente</option>
				<option value="finalizada" selected={values.estado === 'finalizada'}>Finalizada</option>
				<option value="suspendida" selected={values.estado === 'suspendida'}>Suspendida</option>
			</select>
			{#if form?.fieldErrors?.estado}
				<p class="field-error">{form.fieldErrors.estado[0]}</p>
			{/if}
		</div>

		<div class="field field-full">
			<span style="font-size: 0.875rem; font-weight: 500;">Empleados asignados (cuadrilla) *</span>
			<div class="crew-grid">
				{#each data.empleados as emp (emp.id)}
					<label class="crew-option">
						<input
							type="checkbox"
							name="empleado_ids"
							value={emp.id}
							checked={selectedEmpleados.has(emp.id)}
						/>
						<span>
							<span class="crew-option-name">{emp.apellido}, {emp.nombre}</span>
							<span class="crew-option-meta">{emp.puesto} · {emp.area}</span>
						</span>
					</label>
				{/each}
			</div>
			{#if form?.fieldErrors?.empleado_ids}
				<p class="field-error">{form.fieldErrors.empleado_ids[0]}</p>
			{/if}
		</div>

		<div class="field field-full">
			<label for="comentario_estado">
				Comentario de estado (opcional en finalizada · obligatorio si es suspendida)
			</label>
			<textarea id="comentario_estado" name="comentario_estado" class="textarea" maxlength="500"
				>{values.comentario_estado}</textarea
			>
			{#if form?.fieldErrors?.comentario_estado}
				<p class="field-error">{form.fieldErrors.comentario_estado[0]}</p>
			{/if}
		</div>

		<div class="field field-full">
			<label for="observaciones">Observaciones (máx. 100 caracteres)</label>
			<input
				id="observaciones"
				name="observaciones"
				type="text"
				class="input"
				maxlength="100"
				value={values.observaciones}
			/>
			<span class="field-hint">Máximo 100 caracteres.</span>
			{#if form?.fieldErrors?.observaciones}
				<p class="field-error">{form.fieldErrors.observaciones[0]}</p>
			{/if}
		</div>
	</div>

	<div class="form-actions">
		<button type="submit" class="btn btn-primary">Guardar cambios</button>
		<a href={resolve('/citas/[id]', { id: data.cita.id })} class="btn btn-secondary">Cancelar</a>
	</div>
</form>
