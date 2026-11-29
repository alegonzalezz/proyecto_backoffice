import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	calcCitaDurationHours,
	formatDiaConFecha,
	formatHorasCortas,
	getEstadoCitaReporteLabel,
	getMonthRange,
	slugifyFilename,
	summarizeCitas
} from '../src/lib/citas-report.ts';

describe('Reporte mensual de citas por cliente', () => {
	it('calcula rango exacto del mes (incluyendo años bisiestos y cambios de año)', () => {
		const nov = getMonthRange('2026-11');
		assert.equal(nov.fechaDesde, '2026-11-01');
		assert.equal(nov.fechaHasta, '2026-11-30');
		assert.equal(nov.label, 'Noviembre 2026');
		assert.equal(nov.prevMes, '2026-10');
		assert.equal(nov.nextMes, '2026-12');

		const dic = getMonthRange('2026-12');
		assert.equal(dic.fechaHasta, '2026-12-31');
		assert.equal(dic.nextMes, '2027-01');

		const ene = getMonthRange('2027-01');
		assert.equal(ene.prevMes, '2026-12');

		const febBisiesto = getMonthRange('2028-02');
		assert.equal(febBisiesto.fechaHasta, '2028-02-29');

		const febNormal = getMonthRange('2026-02');
		assert.equal(febNormal.fechaHasta, '2026-02-28');
	});

	it('calcula duraciones en horas y suma correctamente excluyendo canceladas de horas efectuadas', () => {
		assert.equal(calcCitaDurationHours('09:00', '10:30'), 1.5);
		assert.equal(calcCitaDurationHours('14:00', '16:00'), 2);

		const resumen = summarizeCitas([
			{ estado: 'finalizada', hora_inicio: '09:00', hora_fin: '10:30' },
			{ estado: 'finalizada', hora_inicio: '14:00', hora_fin: '16:00' },
			{ estado: 'pendiente', hora_inicio: '10:00', hora_fin: '11:00' },
			{ estado: 'suspendida', hora_inicio: '15:00', hora_fin: '17:00' }
		]);

		assert.equal(resumen.totalCitas, 4);
		assert.equal(resumen.efectuadas, 2);
		assert.equal(resumen.pendientes, 1);
		assert.equal(resumen.canceladas, 1);
		assert.equal(resumen.horasEfectuadas, 3.5);
		assert.equal(resumen.horasPendientes, 1);
		assert.equal(resumen.horasCanceladas, 2);
	});

	it('formatea días, horas, etiquetas y nombres de archivo PDF', () => {
		assert.equal(formatDiaConFecha('2026-11-23'), 'Lun 23/11/2026');
		assert.equal(formatHorasCortas(3.5), '3,5 hs');
		assert.equal(getEstadoCitaReporteLabel('finalizada'), 'Efectuada');
		assert.equal(getEstadoCitaReporteLabel('suspendida'), 'Cancelada');
		assert.equal(getEstadoCitaReporteLabel('pendiente'), 'Pendiente');
		assert.equal(slugifyFilename('Metalúrgica del Sur S.A.'), 'metalurgica-del-sur-s-a');
	});
});
