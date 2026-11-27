<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let values = $derived({
		nombre: form?.values?.nombre ?? data.empleado.nombre,
		apellido: form?.values?.apellido ?? data.empleado.apellido,
		email: form?.values?.email ?? data.empleado.email,
		puesto: form?.values?.puesto ?? data.empleado.puesto,
		area: form?.values?.area ?? data.empleado.area,
		fecha_ingreso: form?.values?.fecha_ingreso ?? data.empleado.fecha_ingreso,
		salario: form?.values?.salario ?? String(data.empleado.salario ?? 0),
		estado: form?.values?.estado ?? data.empleado.estado
	});
</script>

<svelte:head>
	<title>Editar {data.empleado.nombre} {data.empleado.apellido} | Empleados | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/empleados')}>Empleados</a>
	<span>/</span>
	<a href={resolve('/empleados/[id]', { id: data.empleado.id })}>
		{data.empleado.nombre}
		{data.empleado.apellido}
	</a>
	<span>/</span>
	<span>Editar</span>
</nav>

<section class="page-header">
	<div>
		<h1>Editar empleado</h1>
		<p>Modificá los datos de {data.empleado.nombre} {data.empleado.apellido}.</p>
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
			<input id="email" name="email" type="email" class="input" required value={values.email} />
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
				step="0.01"
				min="0"
				class="input"
				required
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
		<button type="submit" class="btn btn-primary">Guardar cambios</button>
		<a href={resolve('/empleados/[id]', { id: data.empleado.id })} class="btn btn-secondary">
			Cancelar
		</a>
	</div>
</form>
