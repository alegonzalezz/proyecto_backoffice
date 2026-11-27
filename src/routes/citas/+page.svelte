<script lang="ts">
	import { resolve } from '$app/paths';
	import { layoutDayEvents, START_TIME_OPTIONS, type PositionedEvent } from '#lib/calendar.ts';
	import type { CitaConRelaciones } from '#lib/server/database.types.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const SLOT_HEIGHT_PX = 32;

	let hayFiltros = $derived(
		Boolean(data.filtros.empleado || data.filtros.cliente || data.filtros.estado)
	);

	function buildCitasUrl(targetSemana: string, keepFilters = true): string {
		const entries: Array<[string, string]> = [];
		if (targetSemana && targetSemana !== data.lunesActual) {
			entries.push(['semana', targetSemana]);
		}
		if (keepFilters) {
			if (data.filtros.empleado) entries.push(['empleado', data.filtros.empleado]);
			if (data.filtros.cliente) entries.push(['cliente', data.filtros.cliente]);
			if (data.filtros.estado) entries.push(['estado', data.filtros.estado]);
		}
		const base = resolve('/citas');
		if (entries.length === 0) return base;
		const qs = entries
			.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
			.join('&');
		return `${base}?${qs}`;
	}

	function newCitaSlotUrl(fecha: string, horaInicio: string): string {
		const base = resolve('/citas/nueva');
		return `${base}?fecha=${encodeURIComponent(fecha)}&hora_inicio=${encodeURIComponent(horaInicio)}`;
	}

	let eventosPorDia = $derived.by(() => {
		const mapa: Record<string, PositionedEvent<CitaConRelaciones>[]> = {};
		for (const dia of data.dias) {
			const delDia = data.citas.filter((c) => c.fecha === dia.iso);
			mapa[dia.iso] = layoutDayEvents(delDia);
		}
		return mapa;
	});

	function eventStyle(ev: PositionedEvent<CitaConRelaciones>): string {
		const top = ev.startSlot * SLOT_HEIGHT_PX + 2;
		const height = Math.max(ev.spanSlots * SLOT_HEIGHT_PX - 4, 26);
		const widthPct = 100 / ev.totalCols;
		const leftPct = ev.col * widthPct;
		return `top:${top}px;height:${height}px;left:calc(${leftPct}% + 2px);width:calc(${widthPct}% - 4px);`;
	}

	function estadoIcon(estado: string): string {
		if (estado === 'finalizada') return '✓';
		if (estado === 'suspendida') return '✕';
		return '•';
	}

	function shortName(emp: { nombre: string; apellido: string }): string {
		const inicial = emp.nombre.trim().charAt(0);
		return inicial ? `${inicial}. ${emp.apellido}` : emp.apellido;
	}

	function eventTooltip(cita: CitaConRelaciones): string {
		const cliente = cita.cliente?.razon_social ?? 'Cliente';
		const equipo = cita.empleados.map((e) => `${e.nombre} ${e.apellido}`).join(', ');
		const partes = [
			`${cita.hora_inicio}–${cita.hora_fin} · ${cliente} (${cita.estado})`,
			equipo ? `Equipo: ${equipo}` : '',
			cita.observaciones ? `Obs: ${cita.observaciones}` : '',
			cita.comentario_estado ? `Comentario: ${cita.comentario_estado}` : ''
		].filter(Boolean);
		return partes.join('\n');
	}
</script>

<svelte:head>
	<title>Calendario de citas | Backoffice</title>
</svelte:head>

<section class="page-header">
	<div>
		<h1>Calendario semanal de citas</h1>
		<p>Agenda de visitas a clientes por cuadrilla (bloques de 30 minutos, 07:00 a 21:00).</p>
	</div>
	<div class="header-actions">
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<a
			href={`${resolve('/citas/nueva')}?fecha=${encodeURIComponent(data.esSemanaActual ? (data.dias.find((d) => d.isToday)?.iso ?? data.lunes) : data.lunes)}`}
			class="btn btn-primary"
		>
			+ Nueva cita
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</div>
</section>

{#if data.creada}
	<div class="alert-success" role="status">Cita agendada correctamente.</div>
{/if}
{#if data.eliminada}
	<div class="alert-success" role="status">La cita fue dada de baja correctamente.</div>
{/if}
{#if data.loadError}
	<div class="alert-error" role="alert">{data.loadError}</div>
{/if}

<div class="cal-controls">
	<div class="cal-nav-group">
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href={buildCitasUrl(data.semanaAnterior)} class="btn btn-secondary btn-sm">
			← Semana anterior
		</a>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href={buildCitasUrl(data.lunesActual)} class="btn btn-secondary btn-sm">Hoy</a>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href={buildCitasUrl(data.semanaSiguiente)} class="btn btn-secondary btn-sm">
			Semana siguiente →
		</a>
		<h2 class="cal-week-title">{data.rangoLabel}</h2>
	</div>

	<div class="cal-summary" aria-label="Resumen de la semana">
		<span class="cal-legend-pill cal-legend-pendiente">
			<span class="cal-dot cal-dot-pendiente"></span>
			Pendientes: {data.resumen.pendientes}
		</span>
		<span class="cal-legend-pill cal-legend-finalizada">
			<span class="cal-dot cal-dot-finalizada"></span>
			Finalizadas: {data.resumen.finalizadas}
		</span>
		<span class="cal-legend-pill cal-legend-suspendida">
			<span class="cal-dot cal-dot-suspendida"></span>
			Suspendidas: {data.resumen.suspendidas}
		</span>
	</div>
</div>

<form method="GET" action={resolve('/citas')} class="toolbar">
	{#if !data.esSemanaActual}
		<input type="hidden" name="semana" value={data.lunes} />
	{/if}
	<select name="empleado" class="select" aria-label="Filtrar por empleado">
		<option value="" selected={data.filtros.empleado === ''}>Todos los empleados</option>
		{#each data.empleadosFiltro as emp (emp.id)}
			<option value={emp.id} selected={data.filtros.empleado === emp.id}>
				{emp.apellido}, {emp.nombre}
			</option>
		{/each}
	</select>
	<select name="cliente" class="select" aria-label="Filtrar por cliente">
		<option value="" selected={data.filtros.cliente === ''}>Todos los clientes</option>
		{#each data.clientesFiltro as cli (cli.id)}
			<option value={cli.id} selected={data.filtros.cliente === cli.id}>
				{cli.razon_social}
			</option>
		{/each}
	</select>
	<select name="estado" class="select" aria-label="Filtrar por estado">
		<option value="" selected={data.filtros.estado === ''}>Todos los estados</option>
		<option value="pendiente" selected={data.filtros.estado === 'pendiente'}>Pendiente</option>
		<option value="finalizada" selected={data.filtros.estado === 'finalizada'}>Finalizada</option>
		<option value="suspendida" selected={data.filtros.estado === 'suspendida'}>Suspendida</option>
	</select>
	<button type="submit" class="btn btn-secondary">Filtrar</button>
	{#if hayFiltros}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href={buildCitasUrl(data.lunes, false)} class="btn btn-secondary">Limpiar</a>
	{/if}
</form>

<div class="cal-scroll">
	<div class="cal-grid">
		<div class="cal-header">
			<div class="cal-header-gutter">Hora</div>
			{#each data.dias as dia (dia.iso)}
				{@const countDia = (eventosPorDia[dia.iso] ?? []).length}
				<div
					class="cal-day-head"
					class:is-today={dia.isToday}
					class:is-weekend={dia.isWeekend && !dia.isToday}
				>
					<span class="cal-day-name">{dia.dayShort}</span>
					<span class="cal-day-num">{dia.dayNum}</span>
					<span class="cal-day-count">
						{#if countDia > 0}
							{countDia} {countDia === 1 ? 'cita' : 'citas'}
						{/if}
					</span>
				</div>
			{/each}
		</div>

		<div class="cal-body">
			<div class="cal-time-col" aria-hidden="true">
				{#each START_TIME_OPTIONS as slot (slot)}
					{@const isHalf = slot.endsWith(':30')}
					<div class="cal-time-label" class:is-hour={!isHalf} class:is-half={isHalf}>
						{slot}
					</div>
				{/each}
			</div>

			{#each data.dias as dia (dia.iso)}
				{@const dayEvents = eventosPorDia[dia.iso] ?? []}
				<div
					class="cal-day-col"
					class:is-today={dia.isToday}
					class:is-weekend={dia.isWeekend && !dia.isToday}
				>
					{#each START_TIME_OPTIONS as slot (slot)}
						{@const isHalf = slot.endsWith(':30')}
						<!-- eslint-disable svelte/no-navigation-without-resolve -->
						<a
							href={newCitaSlotUrl(dia.iso, slot)}
							class="cal-slot"
							class:is-half={isHalf}
							title={`Nueva cita el ${dia.dayLong} ${dia.dayNum} a las ${slot}`}
						>
							<span class="cal-slot-plus">+</span>
						</a>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
					{/each}

					<div class="cal-events-layer">
						{#each dayEvents as ev (ev.item.id)}
							<a
								href={resolve('/citas/[id]', { id: ev.item.id })}
								class={`cal-event cal-event-${ev.item.estado}`}
								style={eventStyle(ev)}
								title={eventTooltip(ev.item)}
							>
								<div class="cal-event-time">
									<span>{ev.item.hora_inicio}–{ev.item.hora_fin}</span>
									<span aria-label={ev.item.estado}>{estadoIcon(ev.item.estado)}</span>
								</div>
								<div class="cal-event-title">
									{ev.item.cliente?.razon_social ?? 'Cliente dado de baja'}
								</div>
								{#if ev.spanSlots >= 2 && ev.item.empleados.length > 0}
									<div class="cal-event-crew">
										{#each ev.item.empleados.slice(0, 3) as emp (emp.id)}
											<span class="cal-emp-chip">{shortName(emp)}</span>
										{/each}
										{#if ev.item.empleados.length > 3}
											<span class="cal-emp-chip">+{ev.item.empleados.length - 3}</span>
										{/if}
									</div>
								{/if}
								{#if ev.spanSlots >= 3 && ev.item.observaciones}
									<div class="cal-event-obs">{ev.item.observaciones}</div>
								{/if}
							</a>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	</div>
</div>

<p class="cal-tip">
	Tip: hacé clic en cualquier horario libre del calendario para agendar una cita en ese bloque, o en
	una cita existente para ver detalles, cambiar su estado o cargar observaciones.
</p>
