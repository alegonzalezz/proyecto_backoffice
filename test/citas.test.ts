import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	formatWeekRangeLabel,
	getWeekDays,
	getWeekStartMonday,
	layoutDayEvents,
	shiftIsoDays,
	START_TIME_OPTIONS,
	END_TIME_OPTIONS
} from '../src/lib/calendar.ts';
import {
	citaCambiarEstadoSchema,
	citaCreateSchema,
	citaUpdateSchema
} from '../src/lib/server/schemas.ts';

function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
	return aStart.slice(0, 5) < bEnd.slice(0, 5) && aEnd.slice(0, 5) > bStart.slice(0, 5);
}

const CLIENTE_ID = '20000000-0000-4000-8000-000000000001';
const EMP_1 = '10000000-0000-4000-8000-000000000001';
const EMP_2 = '10000000-0000-4000-8000-000000000002';

describe('Calendario semanal de citas (utilidades y layout)', () => {
	it('calcula lunes a domingo y navega semanas anteriores y siguientes', () => {
		// 2026-11-27 es viernes -> lunes es 2026-11-23
		const lunes = getWeekStartMonday('2026-11-27');
		assert.equal(lunes, '2026-11-23');

		// 2026-11-29 es domingo -> mismo lunes 2026-11-23
		assert.equal(getWeekStartMonday('2026-11-29'), '2026-11-23');

		const dias = getWeekDays(lunes, '2026-11-27');
		assert.equal(dias.length, 7);
		assert.equal(dias[0].iso, '2026-11-23');
		assert.equal(dias[0].dayShort, 'Lun');
		assert.equal(dias[4].isToday, true);
		assert.equal(dias[6].iso, '2026-11-29');
		assert.equal(dias[6].dayShort, 'Dom');

		assert.equal(shiftIsoDays(lunes, -7), '2026-11-16');
		assert.equal(shiftIsoDays(lunes, 7), '2026-11-30');
		assert.equal(formatWeekRangeLabel('2026-11-23'), '23 – 29 nov 2026');
		assert.equal(formatWeekRangeLabel('2026-11-30'), '30 nov – 6 dic 2026');
	});

	it('genera 28 bloques de 30 min entre 07:00 y 21:00', () => {
		assert.equal(START_TIME_OPTIONS.length, 28);
		assert.equal(START_TIME_OPTIONS[0], '07:00');
		assert.equal(START_TIME_OPTIONS.at(-1), '20:30');
		assert.equal(END_TIME_OPTIONS[0], '07:30');
		assert.equal(END_TIME_OPTIONS.at(-1), '21:00');
	});

	it('ubica citas superpuestas en columnas lado a lado y sin solapar las contiguas', () => {
		const positioned = layoutDayEvents([
			{ id: 'a', hora_inicio: '09:00', hora_fin: '10:30' },
			{ id: 'b', hora_inicio: '09:30', hora_fin: '11:00' },
			{ id: 'c', hora_inicio: '11:00', hora_fin: '12:00' }
		]);

		const byId = Object.fromEntries(positioned.map((p) => [p.item.id, p]));
		assert.equal(byId.a.totalCols, 2);
		assert.equal(byId.b.totalCols, 2);
		assert.notEqual(byId.a.col, byId.b.col);
		assert.equal(byId.c.totalCols, 1);
		assert.equal(byId.c.col, 0);
	});

	it('detecta solapamiento estricto sin marcar citas contiguas', () => {
		assert.equal(rangesOverlap('09:00', '10:00', '10:00', '11:00'), false);
		assert.equal(rangesOverlap('09:00', '10:30', '10:00', '11:00'), true);
		assert.equal(rangesOverlap('09:00', '11:00', '09:30', '10:00'), true);
	});
});

describe('Validación Zod de citas', () => {
	it('acepta cita válida con cuadrilla multi-empleado y observaciones <= 100 chars', () => {
		const res = citaCreateSchema.safeParse({
			cliente_id: CLIENTE_ID,
			empleado_ids: [EMP_1, EMP_2, EMP_1],
			fecha: '2026-11-27',
			hora_inicio: '09:00',
			hora_fin: '10:30',
			observaciones: 'Revisión general de tableros.'
		});
		assert.equal(res.success, true);
		if (res.success) {
			assert.deepEqual(res.data.empleado_ids, [EMP_1, EMP_2]);
		}
	});

	it('rechaza horarios fuera de bloques de 30 min, fuera de 07:00-21:00 o fin <= inicio', () => {
		const badMinute = citaCreateSchema.safeParse({
			cliente_id: CLIENTE_ID,
			empleado_ids: [EMP_1],
			fecha: '2026-11-27',
			hora_inicio: '09:15',
			hora_fin: '10:00'
		});
		assert.equal(badMinute.success, false);

		const badOrder = citaCreateSchema.safeParse({
			cliente_id: CLIENTE_ID,
			empleado_ids: [EMP_1],
			fecha: '2026-11-27',
			hora_inicio: '11:00',
			hora_fin: '10:30'
		});
		assert.equal(badOrder.success, false);
	});

	it('rechaza observaciones de más de 100 caracteres', () => {
		const res = citaCreateSchema.safeParse({
			cliente_id: CLIENTE_ID,
			empleado_ids: [EMP_1],
			fecha: '2026-11-27',
			hora_inicio: '09:00',
			hora_fin: '10:00',
			observaciones: 'x'.repeat(101)
		});
		assert.equal(res.success, false);
	});

	it('exige comentario obligatorio en estado suspendida y lo permite vacío en finalizada', () => {
		const suspSinComentario = citaCambiarEstadoSchema.safeParse({
			estado: 'suspendida',
			comentario_estado: '   '
		});
		assert.equal(suspSinComentario.success, false);

		const suspConComentario = citaCambiarEstadoSchema.safeParse({
			estado: 'suspendida',
			comentario_estado: 'Cliente cerrado por feriado'
		});
		assert.equal(suspConComentario.success, true);

		const finSinComentario = citaCambiarEstadoSchema.safeParse({
			estado: 'finalizada',
			comentario_estado: ''
		});
		assert.equal(finSinComentario.success, true);

		const updSuspSinComentario = citaUpdateSchema.safeParse({
			cliente_id: CLIENTE_ID,
			empleado_ids: [EMP_1],
			fecha: '2026-11-27',
			hora_inicio: '09:00',
			hora_fin: '10:00',
			estado: 'suspendida',
			comentario_estado: ''
		});
		assert.equal(updSuspSinComentario.success, false);
	});
});
