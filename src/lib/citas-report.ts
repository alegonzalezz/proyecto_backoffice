import { timeToMinutes } from './calendar.ts';
import { formatDate, todayBuenosAiresInput } from './format.ts';

const MONTH_KEY_REGEX = /^(\d{4})-(0[1-9]|1[0-2])$/;

const MONTH_NAMES = [
	'Enero',
	'Febrero',
	'Marzo',
	'Abril',
	'Mayo',
	'Junio',
	'Julio',
	'Agosto',
	'Septiembre',
	'Octubre',
	'Noviembre',
	'Diciembre'
];

const WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export function isValidMonthKey(value: string): boolean {
	return MONTH_KEY_REGEX.test(value.trim());
}

export function currentMonthBuenosAires(): string {
	return todayBuenosAiresInput().slice(0, 7);
}

export interface MonthRangeInfo {
	mes: string;
	fechaDesde: string;
	fechaHasta: string;
	label: string;
	prevMes: string;
	nextMes: string;
}

export function getMonthRange(rawMonth: string): MonthRangeInfo {
	const match = MONTH_KEY_REGEX.exec(rawMonth.trim());
	const normalized = match ? rawMonth.trim() : currentMonthBuenosAires();
	const [yearStr, monthStr] = normalized.split('-');
	const year = Number(yearStr);
	const month = Number(monthStr); // 1..12

	// Día 0 del mes siguiente = último día exacto del mes actual (maneja bisiestos)
	const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
	const fechaDesde = `${yearStr}-${monthStr}-01`;
	const fechaHasta = `${yearStr}-${monthStr}-${String(lastDay).padStart(2, '0')}`;

	const prevYear = month === 1 ? year - 1 : year;
	const prevMonth = month === 1 ? 12 : month - 1;
	const nextYear = month === 12 ? year + 1 : year;
	const nextMonth = month === 12 ? 1 : month + 1;

	return {
		mes: normalized,
		fechaDesde,
		fechaHasta,
		label: `${MONTH_NAMES[month - 1]} ${year}`,
		prevMes: `${prevYear}-${String(prevMonth).padStart(2, '0')}`,
		nextMes: `${nextYear}-${String(nextMonth).padStart(2, '0')}`
	};
}

export function calcCitaDurationHours(horaInicio: string, horaFin: string): number {
	const diffMinutes = timeToMinutes(horaFin) - timeToMinutes(horaInicio);
	if (diffMinutes <= 0) return 0;
	return Math.round((diffMinutes / 60) * 100) / 100;
}

export function formatHorasCortas(hours: number): string {
	const formatted = new Intl.NumberFormat('es-AR', {
		minimumFractionDigits: 0,
		maximumFractionDigits: 2
	}).format(hours);
	return `${formatted} hs`;
}

export function formatDiaConFecha(isoDate: string): string {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
	if (!m) return formatDate(isoDate);
	const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
	const weekday = WEEKDAYS_SHORT[date.getUTCDay()];
	return `${weekday} ${formatDate(isoDate)}`;
}

export function getEstadoCitaReporteLabel(estado: string): string {
	if (estado === 'finalizada') return 'Efectuada';
	if (estado === 'suspendida') return 'Cancelada';
	if (estado === 'pendiente') return 'Pendiente';
	return estado;
}

export interface CitasResumenMensual {
	totalCitas: number;
	efectuadas: number;
	pendientes: number;
	canceladas: number;
	horasEfectuadas: number;
	horasPendientes: number;
	horasCanceladas: number;
}

export function summarizeCitas<T extends { estado: string; hora_inicio: string; hora_fin: string }>(
	citas: T[]
): CitasResumenMensual {
	let efectuadas = 0;
	let pendientes = 0;
	let canceladas = 0;
	let horasEfectuadas = 0;
	let horasPendientes = 0;
	let horasCanceladas = 0;

	for (const c of citas) {
		const hs = calcCitaDurationHours(c.hora_inicio, c.hora_fin);
		if (c.estado === 'finalizada') {
			efectuadas += 1;
			horasEfectuadas += hs;
		} else if (c.estado === 'suspendida') {
			canceladas += 1;
			horasCanceladas += hs;
		} else {
			pendientes += 1;
			horasPendientes += hs;
		}
	}

	const round2 = (n: number) => Math.round(n * 100) / 100;

	return {
		totalCitas: citas.length,
		efectuadas,
		pendientes,
		canceladas,
		horasEfectuadas: round2(horasEfectuadas),
		horasPendientes: round2(horasPendientes),
		horasCanceladas: round2(horasCanceladas)
	};
}

export function slugifyFilename(input: string): string {
	return input
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 50);
}
