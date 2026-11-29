<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		calcCitaDurationHours,
		formatDiaConFecha,
		formatHorasCortas,
		getEstadoCitaReporteLabel
	} from '#lib/citas-report.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatDateTime, formatHorasSemanales } from '#lib/format.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let generandoPdf = $state(false);
	let pdfError = $state<string | null>(null);

	function periodoHref(mes: string): string {
		const base = resolve('/clientes/[id]', { id: data.cliente.id });
		if (mes === data.periodo.mesActual) return base;
		return `${base}?mes=${encodeURIComponent(mes)}`;
	}

	function estadoBadgeClass(estado: string): string {
		if (estado === 'finalizada') return 'badge badge-success';
		if (estado === 'suspendida') return 'badge badge-danger';
		return 'badge badge-info';
	}

	async function handleDescargarPdf() {
		generandoPdf = true;
		pdfError = null;
		try {
			const { downloadClienteCitasPdf } = await import('#lib/pdf/cliente-citas-pdf.ts');
			await downloadClienteCitasPdf({
				cliente: {
					razon_social: data.cliente.razon_social,
					cuit: data.cliente.cuit,
					direccion: data.cliente.direccion,
					contacto: data.cliente.contacto,
					horas_semanales: data.cliente.horas_semanales
				},
				periodoLabel: data.periodo.label,
				periodoKey: data.periodo.key,
				citas: data.citas.map((c) => ({
					fecha: c.fecha,
					hora_inicio: c.hora_inicio,
					hora_fin: c.hora_fin,
					estado: c.estado,
					observaciones: c.observaciones,
					comentario_estado: c.comentario_estado,
					empleados: c.empleados.map((e) => ({ nombre: e.nombre, apellido: e.apellido }))
				})),
				resumen: data.resumen
			});
		} catch {
			pdfError = 'No se pudo generar el PDF. Intentá nuevamente.';
		} finally {
			generandoPdf = false;
		}
	}
</script>

<svelte:head>
	<title>{data.cliente.razon_social} | Clientes | Backoffice</title>
</svelte:head>

<nav class="breadcrumbs" aria-label="Ruta de navegación">
	<a href={resolve('/clientes')}>Clientes</a>
	<span>/</span>
	<span>{data.cliente.razon_social}</span>
</nav>

<section class="page-header">
	<div>
		<h1>{data.cliente.razon_social}</h1>
		<p class="mono">CUIT {data.cliente.cuit}</p>
	</div>
	<div class="header-actions">
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<a
			href={`${resolve('/citas/nueva')}?cliente_id=${encodeURIComponent(data.cliente.id)}`}
			class="btn btn-primary"
		>
			+ Agendar cita
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
		<a href={resolve('/clientes/[id]/editar', { id: data.cliente.id })} class="btn btn-secondary">
			Editar
		</a>
		<a href={resolve('/clientes')} class="btn btn-secondary">Volver al listado</a>
	</div>
</section>

{#if data.creado}
	<div class="alert-success" role="status" aria-live="polite">Cliente creado correctamente.</div>
{/if}
{#if data.actualizado}
	<div class="alert-success" role="status" aria-live="polite">Cambios guardados correctamente.</div>
{/if}
{#if form?.error}
	<div class="alert-error" role="alert" aria-live="polite">{form.error}</div>
{/if}
{#if pdfError}
	<div class="alert-error" role="alert" aria-live="polite">{pdfError}</div>
{/if}

<div class="section-stack">
	<section class="card">
		<h2 class="card-title">Datos del cliente</h2>
		<dl class="detail-grid">
			<div class="detail-item">
				<dt>Estado</dt>
				<dd><StatusBadge estado={data.cliente.estado} /></dd>
			</div>
			<div class="detail-item">
				<dt>CUIT</dt>
				<dd class="mono">{data.cliente.cuit}</dd>
			</div>
			<div class="detail-item">
				<dt>Contacto</dt>
				<dd>{data.cliente.contacto}</dd>
			</div>
			<div class="detail-item">
				<dt>Email</dt>
				<dd>{data.cliente.email}</dd>
			</div>
			<div class="detail-item">
				<dt>Teléfono</dt>
				<dd>{data.cliente.telefono ?? '—'}</dd>
			</div>
			<div class="detail-item">
				<dt>Dirección</dt>
				<dd>{data.cliente.direccion ?? '—'}</dd>
			</div>
			<div class="detail-item">
				<dt>Horas semanales a cumplir</dt>
				<dd class="tnum">{formatHorasSemanales(data.cliente.horas_semanales)}</dd>
			</div>
			<div class="detail-item">
				<dt>Última actualización</dt>
				<dd class="tnum">{formatDateTime(data.cliente.updated_at)}</dd>
			</div>
		</dl>
	</section>

	<section class="card">
		<div class="report-header">
			<div>
				<h2 class="card-title" style="margin-bottom: 0.2rem;">
					Citas y horas — {data.periodo.label}
				</h2>
				<p class="cell-muted" style="margin: 0;">
					Detalle de visitas efectuadas, pendientes y canceladas con empleados y observaciones.
				</p>
			</div>

			<div class="header-actions">
				<button
					type="button"
					class="btn btn-primary btn-sm"
					onclick={handleDescargarPdf}
					disabled={generandoPdf}
				>
					<svg
						viewBox="0 0 24 24"
						width="15"
						height="15"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
						<polyline points="7 10 12 15 17 10" />
						<line x1="12" y1="15" x2="12" y2="3" />
					</svg>
					{generandoPdf ? 'Generando PDF…' : 'Descargar PDF'}
				</button>
			</div>
		</div>

		<div class="report-nav">
			<div class="cal-nav-group">
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a href={periodoHref(data.periodo.prevMes)} class="btn btn-secondary btn-sm">
					← Mes anterior
				</a>
				<a href={periodoHref(data.periodo.mesActual)} class="btn btn-secondary btn-sm">
					Mes actual
				</a>
				<a href={periodoHref(data.periodo.nextMes)} class="btn btn-secondary btn-sm">
					Mes siguiente →
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</div>
			<div class="cal-nav-group">
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				{#if data.periodo.verTodo}
					<a href={periodoHref(data.periodo.mesActual)} class="btn btn-secondary btn-sm">
						Ver por mes
					</a>
				{:else}
					<a href={periodoHref('todos')} class="btn btn-secondary btn-sm">
						Ver todo el historial
					</a>
				{/if}
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</div>
		</div>

		<div class="kpi-strip">
			<div class="kpi-card kpi-success">
				<span class="kpi-label">Horas efectuadas</span>
				<strong class="kpi-value tnum">{formatHorasCortas(data.resumen.horasEfectuadas)}</strong>
				<span class="kpi-sub tnum">
					{data.resumen.efectuadas}
					{data.resumen.efectuadas === 1 ? 'cita' : 'citas'}
				</span>
			</div>
			<div class="kpi-card kpi-indigo">
				<span class="kpi-label">Horas pendientes</span>
				<strong class="kpi-value tnum">{formatHorasCortas(data.resumen.horasPendientes)}</strong>
				<span class="kpi-sub tnum">
					{data.resumen.pendientes}
					{data.resumen.pendientes === 1 ? 'cita' : 'citas'}
				</span>
			</div>
			<div class="kpi-card kpi-danger">
				<span class="kpi-label">Canceladas / Suspendidas</span>
				<strong class="kpi-value tnum">{data.resumen.canceladas}</strong>
				<span class="kpi-sub tnum">No suman al total de horas</span>
			</div>
			<div class="kpi-card">
				<span class="kpi-label">Compromiso semanal</span>
				<strong class="kpi-value tnum">{formatHorasCortas(data.cliente.horas_semanales)}</strong>
				<span class="kpi-sub">Por semana</span>
			</div>
		</div>

		{#if data.citas.length === 0}
			<div class="empty-state">
				<h3>Sin citas en {data.periodo.label.toLowerCase()}</h3>
				<p>No hay visitas registradas para este cliente en el período seleccionado.</p>
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					href={`${resolve('/citas/nueva')}?cliente_id=${encodeURIComponent(data.cliente.id)}`}
					class="btn btn-primary btn-sm"
				>
					+ Agendar cita
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</div>
		{:else}
			<div class="table-wrap">
				<table class="data-table">
					<thead>
						<tr>
							<th>Día</th>
							<th>Horario</th>
							<th>Estado</th>
							<th>Empleados</th>
							<th style="text-align: right;">Hs</th>
							<th>Observaciones y comentario</th>
							<th>Acción</th>
						</tr>
					</thead>
					<tbody>
						{#each data.citas as cita (cita.id)}
							{@const hs = calcCitaDurationHours(cita.hora_inicio, cita.hora_fin)}
							<tr>
								<td class="tnum" style="white-space: nowrap;">{formatDiaConFecha(cita.fecha)}</td>
								<td class="mono" style="white-space: nowrap;">
									{cita.hora_inicio}–{cita.hora_fin}
								</td>
								<td>
									<span class={estadoBadgeClass(cita.estado)}>
										{getEstadoCitaReporteLabel(cita.estado)}
									</span>
								</td>
								<td>
									{#if cita.empleados.length === 0}
										<span class="cell-muted">Sin asignar</span>
									{:else}
										<div class="emp-list-inline">
											{#each cita.empleados as emp (emp.id)}
												<a href={resolve('/empleados/[id]', { id: emp.id })} class="emp-pill-link">
													{emp.apellido}, {emp.nombre}
												</a>
											{/each}
										</div>
									{/if}
								</td>
								<td class="mono" style="text-align: right; white-space: nowrap;">
									{#if cita.estado === 'suspendida'}
										<span class="cell-muted" title="Cita cancelada: no suma horas">—</span>
									{:else}
										<strong>{formatHorasCortas(hs)}</strong>
									{/if}
								</td>
								<td>
									<div class="detail-notes">
										{#if cita.observaciones}
											<div>{cita.observaciones}</div>
										{/if}
										{#if cita.comentario_estado}
											<div class="cell-muted">
												<strong>
													{cita.estado === 'suspendida' ? 'Motivo:' : 'Comentario:'}
												</strong>
												{cita.comentario_estado}
											</div>
										{/if}
										{#if !cita.observaciones && !cita.comentario_estado}
											<span class="cell-muted">—</span>
										{/if}
									</div>
								</td>
								<td>
									<a
										href={resolve('/citas/[id]', { id: cita.id })}
										class="btn btn-secondary btn-sm"
									>
										Ver
									</a>
								</td>
							</tr>
						{/each}
					</tbody>
					<tfoot>
						<tr class="tfoot-total">
							<td colspan="4">
								Total de horas efectuadas ({data.periodo.label})
								{#if data.resumen.horasPendientes > 0}
									<span class="cell-muted" style="font-weight: 400; margin-left: 0.5rem;">
										· {formatHorasCortas(data.resumen.horasPendientes)} pendientes
									</span>
								{/if}
							</td>
							<td class="mono" style="text-align: right; white-space: nowrap;">
								{formatHorasCortas(data.resumen.horasEfectuadas)}
							</td>
							<td colspan="2" class="cell-muted" style="font-weight: 400;">
								{data.resumen.efectuadas} efectuadas · {data.resumen.pendientes} pendientes ·
								{data.resumen.canceladas} canceladas
							</td>
						</tr>
					</tfoot>
				</table>
			</div>
		{/if}
	</section>

	<section class="card">
		<h2 class="card-title">Baja lógica</h2>
		<p class="cell-muted">El cliente dejará de aparecer en los listados activos.</p>
		<ConfirmDelete
			action="?/eliminar"
			triggerLabel="Dar de baja cliente"
			confirmTitle={`¿Confirmás dar de baja a ${data.cliente.razon_social}?`}
			confirmMessage="El registro quedará marcado como dado de baja en la base de datos."
			confirmButtonLabel="Sí, dar de baja"
		/>
	</section>
</div>
