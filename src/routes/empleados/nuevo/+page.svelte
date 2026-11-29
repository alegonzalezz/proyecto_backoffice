<script lang="ts">
	import { resolve } from '$app/paths';
	import { todayBuenosAiresInput } from '#lib/format.ts';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	let values = $derived({
		nombre: form?.values?.nombre ?? '',
		apellido: form?.values?.apellido ?? '',
		email: form?.values?.email ?? '',
		puesto: form?.values?.puesto ?? '',
		area: form?.values?.area ?? '',
		fecha_ingreso: form?.values?.fecha_ingreso ?? todayBuenosAiresInput(),
		salario: form?.values?.salario ?? '0',
		estado: form?.values?.estado ?? 'activo'
	});
</script>

<svelte:head>
	<title>Nuevo empleado | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/empleados')}>Empleados</a>
	<span>/</span>
	<span>Nuevo empleado</span>
</nav>

<section class="page-header">
	<div>
		<h1>Nuevo empleado</h1>
		<p>Completá los datos para dar de alta un empleado.</p>
	</div>
</section>

{#if form?.error}
	<div class="alert-error" role="alert">{form.error}</div>
{/if}

<form method="POST" class="card">
	<div class="form-grid">
		<div class="field">
			<label for="nombre">Nombre *</label>
			<input id="nombre" name="nombre" type="text" class="input" required value={values.nombre} />
			{#if form?.fieldErrors?.nombre}
				<p class="field-error">{form.fieldErrors.nombre[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="apellido">Apellido *</label>
			<input
				id="apellido"
				name="apellido"
				type="text"
				class="input"
				required
				value={values.apellido}
			/>
			{#if form?.fieldErrors?.apellido}
				<p class="field-error">{form.fieldErrors.apellido[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="email">Email *</label>
			<input
				id="email"
				name="email"
				type="email"
				class="input"
				autocomplete="email"
				spellcheck={false}
				required
				value={values.email}
			/>
			{#if form?.fieldErrors?.email}
				<p class="field-error">{form.fieldErrors.email[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="puesto">Puesto *</label>
			<input id="puesto" name="puesto" type="text" class="input" required value={values.puesto} />
			{#if form?.fieldErrors?.puesto}
				<p class="field-error">{form.fieldErrors.puesto[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="area">Área *</label>
			<input id="area" name="area" type="text" class="input" required value={values.area} />
			{#if form?.fieldErrors?.area}
				<p class="field-error">{form.fieldErrors.area[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="fecha_ingreso">Fecha de ingreso *</label>
			<input
				id="fecha_ingreso"
				name="fecha_ingreso"
				type="date"
				class="input"
				required
				value={values.fecha_ingreso}
			/>
			{#if form?.fieldErrors?.fecha_ingreso}
				<p class="field-error">{form.fieldErrors.fecha_ingreso[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="salario">Salario mensual (ARS) *</label>
			<input
				id="salario"
				name="salario"
				type="number"
				inputmode="decimal"
				step="0.01"
				min="0"
				class="input tnum"
				required
				placeholder="Ej: 1500000"
				value={values.salario}
			/>
			<span class="field-hint">Monto en pesos argentinos (ARS).</span>
			{#if form?.fieldErrors?.salario}
				<p class="field-error">{form.fieldErrors.salario[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="estado">Estado *</label>
			<select id="estado" name="estado" class="select" required>
				<option value="activo" selected={values.estado === 'activo'}>Activo</option>
				<option value="licencia" selected={values.estado === 'licencia'}>Licencia</option>
				<option value="inactivo" selected={values.estado === 'inactivo'}>Inactivo</option>
			</select>
			{#if form?.fieldErrors?.estado}
				<p class="field-error">{form.fieldErrors.estado[0]}</p>
			{/if}
		</div>
	</div>

	<div class="form-actions">
		<button type="submit" class="btn btn-primary">Guardar empleado</button>
		<a href={resolve('/empleados')} class="btn btn-secondary">Cancelar</a>
	</div>
</form>
