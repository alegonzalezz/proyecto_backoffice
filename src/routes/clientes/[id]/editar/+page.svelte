<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let values = $derived({
		razon_social: form?.values?.razon_social ?? data.cliente.razon_social,
		cuit: form?.values?.cuit ?? data.cliente.cuit,
		contacto: form?.values?.contacto ?? data.cliente.contacto,
		email: form?.values?.email ?? data.cliente.email,
		telefono: form?.values?.telefono ?? data.cliente.telefono ?? '',
		direccion: form?.values?.direccion ?? data.cliente.direccion ?? '',
		horas_semanales: form?.values?.horas_semanales ?? String(data.cliente.horas_semanales ?? 0),
		estado: form?.values?.estado ?? data.cliente.estado
	});
</script>

<svelte:head>
	<title>Editar {data.cliente.razon_social} | Clientes | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/clientes')}>Clientes</a>
	<span>/</span>
	<a href={resolve('/clientes/[id]', { id: data.cliente.id })}>{data.cliente.razon_social}</a>
	<span>/</span>
	<span>Editar</span>
</nav>

<section class="page-header">
	<div>
		<h1>Editar cliente</h1>
		<p>Modificá los datos de {data.cliente.razon_social}.</p>
	</div>
</section>

{#if form?.error}
	<div class="alert-error" role="alert">{form.error}</div>
{/if}

<form method="POST" class="card">
	<div class="form-grid">
		<div class="field">
			<label for="razon_social">Razón social *</label>
			<input
				id="razon_social"
				name="razon_social"
				type="text"
				class="input"
				required
				value={values.razon_social}
			/>
			{#if form?.fieldErrors?.razon_social}
				<p class="field-error">{form.fieldErrors.razon_social[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="cuit">CUIT *</label>
			<input id="cuit" name="cuit" type="text" class="input" required value={values.cuit} />
			<span class="field-hint">Formato XX-XXXXXXXX-X (11 dígitos)</span>
			{#if form?.fieldErrors?.cuit}
				<p class="field-error">{form.fieldErrors.cuit[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="contacto">Persona de contacto *</label>
			<input
				id="contacto"
				name="contacto"
				type="text"
				class="input"
				required
				value={values.contacto}
			/>
			{#if form?.fieldErrors?.contacto}
				<p class="field-error">{form.fieldErrors.contacto[0]}</p>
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
			<label for="telefono">Teléfono</label>
			<input id="telefono" name="telefono" type="text" class="input" value={values.telefono} />
			{#if form?.fieldErrors?.telefono}
				<p class="field-error">{form.fieldErrors.telefono[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="estado">Estado *</label>
			<select id="estado" name="estado" class="select" required>
				<option value="activo" selected={values.estado === 'activo'}>Activo</option>
				<option value="inactivo" selected={values.estado === 'inactivo'}>Inactivo</option>
			</select>
			{#if form?.fieldErrors?.estado}
				<p class="field-error">{form.fieldErrors.estado[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="horas_semanales">Horas semanales a cumplir *</label>
			<input
				id="horas_semanales"
				name="horas_semanales"
				type="number"
				step="0.5"
				min="0"
				max="168"
				class="input"
				required
				value={values.horas_semanales}
			/>
			<span class="field-hint">Cantidad de horas por semana comprometidas (0 a 168).</span>
			{#if form?.fieldErrors?.horas_semanales}
				<p class="field-error">{form.fieldErrors.horas_semanales[0]}</p>
			{/if}
		</div>

		<div class="field field-full">
			<label for="direccion">Dirección</label>
			<input id="direccion" name="direccion" type="text" class="input" value={values.direccion} />
			{#if form?.fieldErrors?.direccion}
				<p class="field-error">{form.fieldErrors.direccion[0]}</p>
			{/if}
		</div>
	</div>

	<div class="form-actions">
		<button type="submit" class="btn btn-primary">Guardar cambios</button>
		<a href={resolve('/clientes/[id]', { id: data.cliente.id })} class="btn btn-secondary">
			Cancelar
		</a>
	</div>
</form>
