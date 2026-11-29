<script lang="ts">
	import { resolve } from '$app/paths';
	import { END_TIME_OPTIONS, getWeekStartMonday, START_TIME_OPTIONS } from '#lib/calendar.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let values = $derived({
		cliente_id: form?.values?.cliente_id ?? data.defaults.cliente_id ?? '',
		fecha: form?.values?.fecha ?? data.defaults.fecha,
		hora_inicio: form?.values?.hora_inicio ?? data.defaults.hora_inicio,
		hora_fin: form?.values?.hora_fin ?? data.defaults.hora_fin,
		observaciones: form?.values?.observaciones ?? ''
	});

	let selectedEmpleados = $derived(
		new Set((form?.values?.empleado_ids_csv ?? '').split(',').filter(Boolean))
	);

	let volverHref = $derived(
		`${resolve('/citas')}?semana=${encodeURIComponent(getWeekStartMonday(values.fecha))}`
	);
</script>

<svelte:head>
	<title>Nueva cita | Calendario | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
	<a href={volverHref}>Citas</a>
	<span>/</span>
	<span>Nueva cita</span>
</nav>

<section class="page-header">
	<div>
		<h1>Nueva cita</h1>
		<p>Agendá una visita a un cliente y asigná uno o más empleados.</p>
	</div>
</section>

{#if data.loadError}
	<div class="alert-error" role="alert">{data.loadError}</div>
{/if}
{#if form?.error}
	<div class="alert-error" role="alert">{form.error}</div>
{/if}

<form method="POST" class="card">
	<div class="form-grid">
		<div class="field field-full">
			<label for="cliente_id">Cliente *</label>
			<select id="cliente_id" name="cliente_id" class="select" required>
				<option value="">Seleccioná un cliente…</option>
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

		<div class="field field-full">
			<span style="font-size: 0.875rem; font-weight: 500;">Empleados asignados (cuadrilla) *</span>
			{#if data.empleados.length === 0}
				<p class="cell-muted">No hay empleados activos disponibles.</p>
			{:else}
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
			{/if}
			<span class="field-hint">
				Podés elegir uno o varios empleados. El sistema impide superponer horarios para el mismo
				empleado.
			</span>
			{#if form?.fieldErrors?.empleado_ids}
				<p class="field-error">{form.fieldErrors.empleado_ids[0]}</p>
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
				placeholder="Ej: Llevar escalera dieléctrica y revisar tablero principal"
				value={values.observaciones}
			/>
			<span class="field-hint">Opcional · hasta 100 caracteres para marcar tareas o notas.</span>
			{#if form?.fieldErrors?.observaciones}
				<p class="field-error">{form.fieldErrors.observaciones[0]}</p>
			{/if}
		</div>
	</div>

	<div class="form-actions">
		<button type="submit" class="btn btn-primary">Agendar cita</button>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href={volverHref} class="btn btn-secondary">Cancelar</a>
	</div>
</form>
