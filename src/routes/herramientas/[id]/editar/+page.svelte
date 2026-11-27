<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let values = $derived({
		nombre: form?.values?.nombre ?? data.herramienta.nombre,
		codigo_serie: form?.values?.codigo_serie ?? data.herramienta.codigo_serie,
		categoria: form?.values?.categoria ?? data.herramienta.categoria,
		estado: form?.values?.estado ?? data.herramienta.estado
	});

	let estaAsignada = $derived(data.herramienta.estado === 'asignada');
</script>

<svelte:head>
	<title>Editar {data.herramienta.nombre} | Herramientas | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/herramientas')}>Herramientas</a>
	<span>/</span>
	<a href={resolve('/herramientas/[id]', { id: data.herramienta.id })}>
		{data.herramienta.nombre}
	</a>
	<span>/</span>
	<span>Editar</span>
</nav>

<section class="page-header">
	<div>
		<h1>Editar herramienta</h1>
		<p>Modificá los datos de {data.herramienta.nombre}.</p>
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
				class="input"
				required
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
				value={values.categoria}
			/>
			{#if form?.fieldErrors?.categoria}
				<p class="field-error">{form.fieldErrors.categoria[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="estado">Estado *</label>
			{#if estaAsignada}
				<input type="hidden" name="estado" value="asignada" />
				<input id="estado" type="text" class="input" value="Asignada" disabled />
				<span class="field-hint">
					Esta herramienta tiene una asignación activa. Registrá su devolución para cambiar el
					estado.
				</span>
			{:else}
				<select id="estado" name="estado" class="select" required>
					<option value="disponible" selected={values.estado === 'disponible'}>Disponible</option>
					<option value="mantenimiento" selected={values.estado === 'mantenimiento'}>
						Mantenimiento
					</option>
					<option value="baja" selected={values.estado === 'baja'}>Baja</option>
				</select>
			{/if}
			{#if form?.fieldErrors?.estado}
				<p class="field-error">{form.fieldErrors.estado[0]}</p>
			{/if}
		</div>
	</div>

	<div class="form-actions">
		<button type="submit" class="btn btn-primary">Guardar cambios</button>
		<a href={resolve('/herramientas/[id]', { id: data.herramienta.id })} class="btn btn-secondary">
			Cancelar
		</a>
	</div>
</form>
