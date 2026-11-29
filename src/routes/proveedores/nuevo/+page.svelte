<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	let values = $derived({
		razon_social: form?.values?.razon_social ?? '',
		cuit: form?.values?.cuit ?? '',
		rubro: form?.values?.rubro ?? '',
		que_vende: form?.values?.que_vende ?? '',
		zona: form?.values?.zona ?? '',
		direccion: form?.values?.direccion ?? '',
		horario_atencion: form?.values?.horario_atencion ?? '',
		contacto: form?.values?.contacto ?? '',
		telefono: form?.values?.telefono ?? '',
		email: form?.values?.email ?? '',
		cbu_cvu: form?.values?.cbu_cvu ?? '',
		alias_pago: form?.values?.alias_pago ?? '',
		envio_en_el_dia: form?.values ? form.values.envio_en_el_dia === '1' : false,
		retiro_en_local: form?.values ? form.values.retiro_en_local === '1' : true,
		condicion_pago: form?.values?.condicion_pago ?? '',
		notas: form?.values?.notas ?? '',
		estado: form?.values?.estado ?? 'activo'
	});
</script>

<svelte:head>
	<title>Nuevo proveedor | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/proveedores')}>Proveedores</a>
	<span>/</span>
	<span>Nuevo proveedor</span>
</nav>

<section class="page-header">
	<div>
		<h1>Nuevo proveedor</h1>
		<p>Cargá qué vende, zona, logística de envío, contacto y CBU/CVU para transferir.</p>
	</div>
</section>

{#if form?.error}
	<div class="alert-error" role="alert" aria-live="polite">{form.error}</div>
{/if}

<form method="POST" class="card">
	<div class="form-grid">
		<div class="field">
			<label for="razon_social">Razón social / Nombre *</label>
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
			<label for="rubro">Rubro *</label>
			<input
				id="rubro"
				name="rubro"
				type="text"
				class="input"
				required
				placeholder="Ej: Electricidad, Ferretería, Informática, Limpieza…"
				value={values.rubro}
			/>
			{#if form?.fieldErrors?.rubro}
				<p class="field-error">{form.fieldErrors.rubro[0]}</p>
			{/if}
		</div>

		<div class="field field-full">
			<label for="que_vende">Qué vende *</label>
			<textarea
				id="que_vende"
				name="que_vende"
				class="textarea"
				required
				maxlength="500"
				placeholder="Ej: Térmicas Schneider, cables unipolares, cajas estancas, herramientas Bosch…"
				>{values.que_vende}</textarea
			>
			{#if form?.fieldErrors?.que_vende}
				<p class="field-error">{form.fieldErrors.que_vende[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="zona">Zona / Localidad *</label>
			<input
				id="zona"
				name="zona"
				type="text"
				class="input"
				required
				placeholder="Ej: Zona Sur · Lanús / CABA · Balvanera"
				value={values.zona}
			/>
			{#if form?.fieldErrors?.zona}
				<p class="field-error">{form.fieldErrors.zona[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="direccion">Dirección</label>
			<input
				id="direccion"
				name="direccion"
				type="text"
				class="input"
				placeholder="Ej: Av. Hipólito Yrigoyen 3890"
				value={values.direccion}
			/>
			{#if form?.fieldErrors?.direccion}
				<p class="field-error">{form.fieldErrors.direccion[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="horario_atencion">Horario de atención</label>
			<input
				id="horario_atencion"
				name="horario_atencion"
				type="text"
				class="input"
				placeholder="Ej: Lun a Vie 8:30 a 18:00"
				value={values.horario_atencion}
			/>
		</div>

		<div class="field">
			<label for="cuit">CUIT (opcional)</label>
			<input
				id="cuit"
				name="cuit"
				type="text"
				inputmode="numeric"
				spellcheck={false}
				autocomplete="off"
				class="input tnum"
				placeholder="30-71445566-2"
				value={values.cuit}
			/>
			{#if form?.fieldErrors?.cuit}
				<p class="field-error">{form.fieldErrors.cuit[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="contacto">Persona de contacto</label>
			<input id="contacto" name="contacto" type="text" class="input" value={values.contacto} />
		</div>

		<div class="field">
			<label for="telefono">Teléfono / WhatsApp</label>
			<input
				id="telefono"
				name="telefono"
				type="tel"
				autocomplete="tel"
				class="input"
				placeholder="+54 9 11 5432-1188"
				value={values.telefono}
			/>
		</div>

		<div class="field">
			<label for="email">Email</label>
			<input
				id="email"
				name="email"
				type="email"
				autocomplete="email"
				spellcheck={false}
				class="input"
				placeholder="ventas@proveedor.com.ar"
				value={values.email}
			/>
			{#if form?.fieldErrors?.email}
				<p class="field-error">{form.fieldErrors.email[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="cbu_cvu">CBU / CVU (22 dígitos)</label>
			<input
				id="cbu_cvu"
				name="cbu_cvu"
				type="text"
				inputmode="numeric"
				spellcheck={false}
				autocomplete="off"
				class="input mono"
				maxlength="30"
				placeholder="0070012320000014589210"
				value={values.cbu_cvu}
			/>
			<span class="field-hint">Opcional · 22 dígitos numéricos para transferencias.</span>
			{#if form?.fieldErrors?.cbu_cvu}
				<p class="field-error">{form.fieldErrors.cbu_cvu[0]}</p>
			{/if}
		</div>

		<div class="field">
			<label for="alias_pago">Alias bancario / Billetera</label>
			<input
				id="alias_pago"
				name="alias_pago"
				type="text"
				spellcheck={false}
				autocomplete="off"
				class="input mono"
				placeholder="Ej: ELECTRO.SUR.MAT"
				value={values.alias_pago}
			/>
		</div>

		<div class="field">
			<label for="condicion_pago">Condición de pago</label>
			<input
				id="condicion_pago"
				name="condicion_pago"
				type="text"
				class="input"
				placeholder="Ej: Transferencia / Cuenta corriente 15 días"
				value={values.condicion_pago}
			/>
		</div>

		<div class="field">
			<label for="estado">Estado *</label>
			<select id="estado" name="estado" class="select" required>
				<option value="activo" selected={values.estado === 'activo'}>Activo</option>
				<option value="inactivo" selected={values.estado === 'inactivo'}>Inactivo</option>
			</select>
		</div>

		<div class="field">
			<span style="font-size: 0.85rem; font-weight: 500; color: var(--color-text-secondary);">
				Logística
			</span>
			<label class="checkbox-row">
				<input type="checkbox" name="envio_en_el_dia" checked={values.envio_en_el_dia} />
				<span>Hace envío en el día</span>
			</label>
		</div>

		<div class="field">
			<span style="font-size: 0.85rem; font-weight: 500; color: var(--color-text-secondary);">
				Mostrador
			</span>
			<label class="checkbox-row">
				<input type="checkbox" name="retiro_en_local" checked={values.retiro_en_local} />
				<span>Permite retiro en local</span>
			</label>
		</div>

		<div class="field field-full">
			<label for="notas">Notas adicionales</label>
			<textarea
				id="notas"
				name="notas"
				class="textarea"
				maxlength="500"
				placeholder="Ej: Pedir antes de las 13 hs para envío en el día; descuento gremio…"
				>{values.notas}</textarea
			>
		</div>
	</div>

	<div class="form-actions">
		<button type="submit" class="btn btn-primary">Guardar proveedor</button>
		<a href={resolve('/proveedores')} class="btn btn-secondary">Cancelar</a>
	</div>
</form>
