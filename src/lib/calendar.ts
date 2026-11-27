import { todayBuenosAiresInput } from './format.ts';

export const CALENDAR_START_HOUR = 7; // 07:00
export const CALENDAR_END_HOUR = 21; // 21:00
export const SLOT_MINUTES = 30;
export const TOTAL_SLOTS = ((CALENDAR_END_HOUR - CALENDAR_START_HOUR) * 60) / SLOT_MINUTES; // 28 slots

export const START_TIME_OPTIONS: string[] = Array.from({ length: TOTAL_SLOTS }, (_, i) => {
	const totalMin = CALENDAR_START_HOUR * 60 + i * SLOT_MINUTES;
	const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
	const mm = String(totalMin % 60).padStart(2, '0');
	return `${hh}:${mm}`;
});

export const END_TIME_OPTIONS: string[] = Array.from({ length: TOTAL_SLOTS }, (_, i) => {
	const totalMin = CALENDAR_START_HOUR * 60 + (i + 1) * SLOT_MINUTES;
	const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
	const mm = String(totalMin % 60).padStart(2, '0');
	return `${hh}:${mm}`;
});

const DAY_NAMES_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const DAY_NAMES_LONG = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const MONTH_NAMES_SHORT = [
	'ene',
	'feb',
	'mar',
	'abr',
	'may',
	'jun',
	'jul',
	'ago',
	'sep',
	'oct',
	'nov',
	'dic'
];

function parseIsoDateUtc(iso: string): Date | null {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
	if (!m) return null;
	const y = Number(m[1]);
	const mo = Number(m[2]);
	const d = Number(m[3]);
	const date = new Date(Date.UTC(y, mo - 1, d));
	if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) {
		return null;
	}
	return date;
}

function formatUtcIsoDate(date: Date): string {
	const y = date.getUTCFullYear();
	const m = String(date.getUTCMonth() + 1).padStart(2, '0');
	const d = String(date.getUTCDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export function isValidCalendarIsoDate(iso: string): boolean {
	return parseIsoDateUtc(iso) !== null;
}

/**
 * Devuelve el lunes (YYYY-MM-DD) de la semana a la que pertenece `isoDate`.
 */
export function getWeekStartMonday(isoDate: string): string {
	const date = parseIsoDateUtc(isoDate) ?? parseIsoDateUtc(todayBuenosAiresInput())!;
	const dayOfWeek = date.getUTCDay(); // 0 = domingo, 1 = lunes, ..., 6 = sábado
	const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
	date.setUTCDate(date.getUTCDate() + diffToMonday);
	return formatUtcIsoDate(date);
}

export function shiftIsoDays(isoDate: string, deltaDays: number): string {
	const date = parseIsoDateUtc(isoDate);
	if (!date) return isoDate;
	date.setUTCDate(date.getUTCDate() + deltaDays);
	return formatUtcIsoDate(date);
}

export interface WeekDayInfo {
	iso: string;
	dayShort: string;
	dayLong: string;
	dayNum: number;
	monthShort: string;
	isToday: boolean;
	isWeekend: boolean;
}

export function getWeekDays(mondayIso: string, todayIso = todayBuenosAiresInput()): WeekDayInfo[] {
	const start = parseIsoDateUtc(getWeekStartMonday(mondayIso))!;
	return Array.from({ length: 7 }, (_, i) => {
		const d = new Date(start.getTime());
		d.setUTCDate(d.getUTCDate() + i);
		const iso = formatUtcIsoDate(d);
		return {
			iso,
			dayShort: DAY_NAMES_SHORT[i],
			dayLong: DAY_NAMES_LONG[i],
			dayNum: d.getUTCDate(),
			monthShort: MONTH_NAMES_SHORT[d.getUTCMonth()],
			isToday: iso === todayIso,
			isWeekend: i >= 5
		};
	});
}

export function formatWeekRangeLabel(mondayIso: string): string {
	const days = getWeekDays(mondayIso);
	const first = days[0];
	const last = days[6];
	const startYear = first.iso.slice(0, 4);
	const endYear = last.iso.slice(0, 4);

	if (startYear !== endYear) {
		return `${first.dayNum} ${first.monthShort} ${startYear} – ${last.dayNum} ${last.monthShort} ${endYear}`;
	}
	if (first.monthShort === last.monthShort) {
		return `${first.dayNum} – ${last.dayNum} ${last.monthShort} ${endYear}`;
	}
	return `${first.dayNum} ${first.monthShort} – ${last.dayNum} ${last.monthShort} ${endYear}`;
}

export function timeToMinutes(hhmm: string): number {
	const parts = hhmm.split(':');
	const h = Number(parts[0] ?? 0);
	const m = Number(parts[1] ?? 0);
	return h * 60 + m;
}

export function formatShortTime(timeStr: string): string {
	return timeStr.slice(0, 5);
}

export function addMinutesToTime(hhmm: string, addMinutes: number): string {
	const total = Math.min(CALENDAR_END_HOUR * 60, timeToMinutes(hhmm) + addMinutes);
	const hh = String(Math.floor(total / 60)).padStart(2, '0');
	const mm = String(total % 60).padStart(2, '0');
	return `${hh}:${mm}`;
}

export interface PositionedEvent<T> {
	item: T;
	startSlot: number;
	spanSlots: number;
	col: number;
	totalCols: number;
}

/**
 * Calcula posición vertical (en slots de 30 min) y columnas lado a lado
 * para citas superpuestas en un mismo día, al estilo Google Calendar.
 */
export function layoutDayEvents<T extends { hora_inicio: string; hora_fin: string }>(
	events: T[]
): PositionedEvent<T>[] {
	if (events.length === 0) return [];

	const baseMinutes = CALENDAR_START_HOUR * 60;
	const sorted = [...events]
		.map((item) => {
			const startMin = timeToMinutes(item.hora_inicio);
			const endMin = timeToMinutes(item.hora_fin);
			const startSlot = Math.max(0, (startMin - baseMinutes) / SLOT_MINUTES);
			const spanSlots = Math.max(1, (endMin - startMin) / SLOT_MINUTES);
			return { item, startMin, endMin, startSlot, spanSlots };
		})
		.sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

	const result: PositionedEvent<T>[] = [];
	let cluster: Array<(typeof sorted)[number] & { col: number }> = [];
	let clusterEnd = -1;

	function flushCluster() {
		if (cluster.length === 0) return;
		const totalCols = Math.max(...cluster.map((e) => e.col)) + 1;
		for (const e of cluster) {
			result.push({
				item: e.item,
				startSlot: e.startSlot,
				spanSlots: e.spanSlots,
				col: e.col,
				totalCols
			});
		}
		cluster = [];
		clusterEnd = -1;
	}

	let colEndTimes: number[] = [];

	for (const ev of sorted) {
		if (cluster.length > 0 && ev.startMin >= clusterEnd) {
			flushCluster();
			colEndTimes = [];
		}

		let assignedCol = colEndTimes.findIndex((endTime) => endTime <= ev.startMin);
		if (assignedCol === -1) {
			assignedCol = colEndTimes.length;
			colEndTimes.push(ev.endMin);
		} else {
			colEndTimes[assignedCol] = ev.endMin;
		}

		cluster.push({ ...ev, col: assignedCol });
		clusterEnd = Math.max(clusterEnd, ev.endMin);
	}

	flushCluster();
	return result;
}
