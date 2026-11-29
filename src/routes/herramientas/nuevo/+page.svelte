<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	let values = $derived({
		nombre: form?.values?.nombre ?? '',
		codigo_serie: form?.values?.codigo_serie ?? '',
		categoria: form?.values?.categoria ?? '',
		estado: form?.values?.estado ?? 'disponible'
	});
</script>

<svelte:head>
	<title>Nueva herramienta | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/herramientas')}>Herramientas</a>
	<span>/</span>
	<span>Nueva herramienta</span>
</nav>

<section class="page-header">
	<div>
		<h1>Nueva herramienta</h1>
		<p>Cargá una herramienta al inventario. Luego podrás asignarla desde su ficha.</p>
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
			<label for="codigo_serie">Código / Serie *</label>
			<input
				id="codigo_serie"
				name="codigo_serie"
				type="text"
				spellcheck={false}
				autocomplete="off"
				class="input mono"
				required
				placeholder="Ej: NB-2026-001"
				value={values.codigo_serie}
			/>
			{#if form?.fieldErrors?.codigo_serie}
				<p class="field-error">{form.fieldErrors.codigo_serie[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="categoria">Categoría *</label>
			<input
				id="categoria"
				name="categoria"
				type="text"
				class="input"
				required
				placeholder="Ej: Informática, Eléctrica, Medición, Seguridad"
				value={values.categoria}
			/>
			{#if form?.fieldErrors?.categoria}
				<p class="field-error">{form.fieldErrors.categoria[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="estado">Estado inicial *</label>
			<select id="estado" name="estado" class="select" required>
				<option value="disponible" selected={values.estado === 'disponible'}>Disponible</option>
				<option value="mantenimiento" selected={values.estado === 'mantenimiento'}>
					Mantenimiento
				</option>
				<option value="baja" selected={values.estado === 'baja'}>Baja</option>
			</select>
			<span class="field-hint">
				Para marcarla como asignada, creala disponible y asignala a un empleado.
			</span>
			{#if form?.fieldErrors?.estado}
				<p class="field-error">{form.fieldErrors.estado[0]}</p>
			{/if}
		</div>
	</div>

	<div class="form-actions">
		<button type="submit" class="btn btn-primary">Guardar herramienta</button>
		<a href={resolve('/herramientas')} class="btn btn-secondary">Cancelar</a>
	</div>
</form>
