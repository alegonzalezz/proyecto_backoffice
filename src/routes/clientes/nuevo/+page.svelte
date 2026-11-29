<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	let values = $derived({
		razon_social: form?.values?.razon_social ?? '',
		cuit: form?.values?.cuit ?? '',
		contacto: form?.values?.contacto ?? '',
		email: form?.values?.email ?? '',
		telefono: form?.values?.telefono ?? '',
		direccion: form?.values?.direccion ?? '',
		horas_semanales: form?.values?.horas_semanales ?? '0',
		estado: form?.values?.estado ?? 'activo'
	});
</script>

<svelte:head>
	<title>Nuevo cliente | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/clientes')}>Clientes</a>
	<span>/</span>
	<span>Nuevo cliente</span>
</nav>

<section class="page-header">
	<div>
		<h1>Nuevo cliente</h1>
		<p>Completá los datos fiscales y de contacto del cliente.</p>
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
			<input
				id="cuit"
				name="cuit"
				type="text"
				inputmode="numeric"
				spellcheck={false}
				autocomplete="off"
				class="input tnum"
				required
				placeholder="30-71234567-8"
				value={values.cuit}
			/>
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
			<input
				id="email"
				name="email"
				type="email"
				autocomplete="email"
				spellcheck={false}
				class="input"
				required
				value={values.email}
			/>
			{#if form?.fieldErrors?.email}
				<p class="field-error">{form.fieldErrors.email[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="telefono">Teléfono</label>
			<input
				id="telefono"
				name="telefono"
				type="tel"
				autocomplete="tel"
				class="input"
				value={values.telefono}
			/>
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
			<input
				id="direccion"
				name="direccion"
				type="text"
				class="input"
				placeholder="Ej: Av. Corrientes 1250, CABA"
				value={values.direccion}
			/>
			{#if form?.fieldErrors?.direccion}
				<p class="field-error">{form.fieldErrors.direccion[0]}</p>
			{/if}
		</div>
	</div>

	<div class="form-actions">
		<button type="submit" class="btn btn-primary">Guardar cliente</button>
		<a href={resolve('/clientes')} class="btn btn-secondary">Cancelar</a>
	</div>
</form>
