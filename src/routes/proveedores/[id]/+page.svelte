<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatDateTime } from '#lib/format.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let copiado = $state<'cbu' | 'alias' | null>(null);

	function whatsappHref(tel: string | null): string | null {
		if (!tel) return null;
		const digits = tel.replace(/\D/g, '');
		if (digits.length < 8) return null;
		return `https://wa.me/${digits}`;
	}

	let waUrl = $derived(whatsappHref(data.proveedor.telefono));

	async function copiar(valor: string, tipo: 'cbu' | 'alias') {
		try {
			await navigator.clipboard.writeText(valor);
			copiado = tipo;
			setTimeout(() => {
				if (copiado === tipo) copiado = null;
			}, 2000);
		} catch {
			// ignorar si clipboard no está disponible
		}
	}
</script>

<svelte:head>
	<title>{data.proveedor.razon_social} | Proveedores | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/proveedores')}>Proveedores</a>
	<span>/</span>
	<span>{data.proveedor.razon_social}</span>
</nav>

<section class="page-header">
	<div>
		<h1>{data.proveedor.razon_social}</h1>
		<p>{data.proveedor.rubro} · {data.proveedor.zona}</p>
	</div>
	<div class="header-actions">
		{#if waUrl}
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a href={waUrl} target="_blank" rel="noopener noreferrer" class="btn btn-primary">
				WhatsApp
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{/if}
		<a
			href={resolve('/proveedores/[id]/editar', { id: data.proveedor.id })}
			class="btn btn-secondary"
		>
			Editar
		</a>
		<a href={resolve('/proveedores')} class="btn btn-secondary">Volver al listado</a>
	</div>
</section>

{#if data.creado}
	<div class="alert-success" role="status" aria-live="polite">Proveedor creado correctamente.</div>
{/if}
{#if data.actualizado}
	<div class="alert-success" role="status" aria-live="polite">Cambios guardados correctamente.</div>
{/if}
{#if form?.error}
	<div class="alert-error" role="alert" aria-live="polite">{form.error}</div>
{/if}

<div class="section-stack">
	<section class="card">
		<h2 class="card-title">Información general y logística</h2>
		<dl class="detail-grid">
			<div class="detail-item">
				<dt>Estado</dt>
				<dd><StatusBadge estado={data.proveedor.estado} /></dd>
			</div>
			<div class="detail-item">
				<dt>Envío en el día</dt>
				<dd>
					{#if data.proveedor.envio_en_el_dia}
						<span class="badge badge-success">Sí, hace envío en el día</span>
					{:else}
						<span class="badge badge-neutral">No realiza envío en el día</span>
					{/if}
				</dd>
			</div>
			<div class="detail-item">
				<dt>Retiro en local</dt>
				<dd>{data.proveedor.retiro_en_local ? 'Sí' : 'No'}</dd>
			</div>
			<div class="detail-item">
				<dt>Zona</dt>
				<dd>{data.proveedor.zona}</dd>
			</div>
			<div class="detail-item">
				<dt>Dirección</dt>
				<dd>{data.proveedor.direccion ?? '—'}</dd>
			</div>
			<div class="detail-item">
				<dt>Horario de atención</dt>
				<dd>{data.proveedor.horario_atencion ?? '—'}</dd>
			</div>
			<div class="detail-item">
				<dt>Contacto</dt>
				<dd>{data.proveedor.contacto ?? '—'}</dd>
			</div>
			<div class="detail-item">
				<dt>Teléfono / WhatsApp</dt>
				<dd>
					{#if data.proveedor.telefono}
						<a href={`tel:${data.proveedor.telefono}`} class="link tnum">
							{data.proveedor.telefono}
						</a>
					{:else}
						—
					{/if}
				</dd>
			</div>
			<div class="detail-item">
				<dt>Email</dt>
				<dd>
					{#if data.proveedor.email}
						<a href={`mailto:${data.proveedor.email}`} class="link">{data.proveedor.email}</a>
					{:else}
						—
					{/if}
				</dd>
			</div>
			<div class="detail-item">
				<dt>CUIT</dt>
				<dd class="mono">{data.proveedor.cuit ?? '—'}</dd>
			</div>
			<div class="detail-item">
				<dt>Última actualización</dt>
				<dd class="tnum">{formatDateTime(data.proveedor.updated_at)}</dd>
			</div>
		</dl>

		<div style="margin-top: 1.25rem;">
			<strong
				style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-text-muted);"
			>
				Qué vende
			</strong>
			<p style="margin: 0.3rem 0 0;">{data.proveedor.que_vende}</p>
		</div>

		{#if data.proveedor.notas}
			<div style="margin-top: 1rem;">
				<strong
					style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-text-muted);"
				>
					Notas
				</strong>
				<p style="margin: 0.3rem 0 0; color: var(--color-text-secondary);">
					{data.proveedor.notas}
				</p>
			</div>
		{/if}
	</section>

	<section class="card">
		<h2 class="card-title">Datos para transferencia</h2>
		<div class="bank-box">
			<div>
				<div class="kpi-label">CBU / CVU</div>
				{#if data.proveedor.cbu_cvu}
					<div class="copy-row">
						<span class="copy-value">{data.proveedor.cbu_cvu}</span>
						<button
							type="button"
							class="btn btn-secondary btn-sm"
							onclick={() => copiar(data.proveedor.cbu_cvu!, 'cbu')}
						>
							{copiado === 'cbu' ? 'Copiado' : 'Copiar'}
						</button>
					</div>
				{:else}
					<p class="cell-muted" style="margin: 0.25rem 0 0;">No cargado</p>
				{/if}
			</div>

			<div>
				<div class="kpi-label">Alias</div>
				{#if data.proveedor.alias_pago}
					<div class="copy-row">
						<span class="copy-value">{data.proveedor.alias_pago}</span>
						<button
							type="button"
							class="btn btn-secondary btn-sm"
							onclick={() => copiar(data.proveedor.alias_pago!, 'alias')}
						>
							{copiado === 'alias' ? 'Copiado' : 'Copiar'}
						</button>
					</div>
				{:else}
					<p class="cell-muted" style="margin: 0.25rem 0 0;">No cargado</p>
				{/if}
			</div>

			<div>
				<div class="kpi-label">Condición de pago</div>
				<p style="margin: 0.25rem 0 0; font-size: 0.92rem;">
					{data.proveedor.condicion_pago ?? '—'}
				</p>
			</div>
		</div>
	</section>

	<section class="card">
		<h2 class="card-title">Baja lógica</h2>
		<p class="cell-muted">El proveedor dejará de figurar en el directorio activo.</p>
		<ConfirmDelete
			action="?/eliminar"
			triggerLabel="Dar de baja proveedor"
			confirmTitle={`¿Confirmás dar de baja a ${data.proveedor.razon_social}?`}
			confirmMessage="El registro quedará marcado como dado de baja en la base de datos."
			confirmButtonLabel="Sí, dar de baja"
		/>
	</section>
</div>
