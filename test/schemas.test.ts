import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatARS, formatHorasSemanales } from '../src/lib/format.ts';
import { clienteCreateSchema, empleadoCreateSchema } from '../src/lib/server/schemas.ts';

describe('Validación de horas semanales en clientes y salario ARS en empleados', () => {
	it('acepta horas semanales válidas (enteras y decimales) y rechaza negativas o > 168', () => {
		const ok = clienteCreateSchema.safeParse({
			razon_social: 'Empresa Test S.A.',
			cuit: '30-71234567-8',
			contacto: 'Ana',
			email: 'ana@test.com.ar',
			direccion: 'Av. Santa Fe 1200',
			horas_semanales: '12.5'
		});
		assert.equal(ok.success, true);
		if (ok.success) {
			assert.equal(ok.data.horas_semanales, 12.5);
			assert.equal(ok.data.direccion, 'Av. Santa Fe 1200');
		}

		const neg = clienteCreateSchema.safeParse({
			razon_social: 'Empresa Test S.A.',
			cuit: '30-71234567-8',
			contacto: 'Ana',
			email: 'ana@test.com.ar',
			horas_semanales: '-2'
		});
		assert.equal(neg.success, false);

		const over = clienteCreateSchema.safeParse({
			razon_social: 'Empresa Test S.A.',
			cuit: '30-71234567-8',
			contacto: 'Ana',
			email: 'ana@test.com.ar',
			horas_semanales: '200'
		});
		assert.equal(over.success, false);
	});

	it('acepta salario ARS >= 0 y rechaza valores negativos o inválidos', () => {
		const ok = empleadoCreateSchema.safeParse({
			nombre: 'Juan',
			apellido: 'Pérez',
			email: 'juan@ejemplo.com.ar',
			puesto: 'Técnico',
			area: 'Operaciones',
			fecha_ingreso: '2026-01-10',
			salario: '1850000.50'
		});
		assert.equal(ok.success, true);
		if (ok.success) {
			assert.equal(ok.data.salario, 1850000.5);
		}

		const neg = empleadoCreateSchema.safeParse({
			nombre: 'Juan',
			apellido: 'Pérez',
			email: 'juan@ejemplo.com.ar',
			puesto: 'Técnico',
			area: 'Operaciones',
			fecha_ingreso: '2026-01-10',
			salario: '-500'
		});
		assert.equal(neg.success, false);
	});

	it('formatea pesos argentinos y horas semanales correctamente', () => {
		assert.match(formatARS(1850000), /1\.850\.000/);
		assert.equal(formatHorasSemanales(1), '1 hora/sem');
		assert.equal(formatHorasSemanales(12.5), '12,5 horas/sem');
	});
});
