import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { proveedorCreateSchema, proveedorUpdateSchema } from '../src/lib/server/schemas.ts';

describe('Validación Zod de proveedores', () => {
	it('acepta proveedor completo normalizando CUIT, email y CBU/CVU de 22 dígitos', () => {
		const res = proveedorCreateSchema.safeParse({
			razon_social: 'Electro Sur S.R.L.',
			cuit: '30714455662',
			rubro: 'Electricidad',
			que_vende: 'Térmicas Schneider y cables unipolares',
			zona: 'Zona Sur · Lanús',
			telefono: '+54 9 11 5432-1188',
			email: 'Ventas@ElectroSur.COM.AR',
			cbu_cvu: '0070 0123 2000 0014 5892 10',
			alias_pago: 'ELECTRO.SUR.MAT',
			envio_en_el_dia: true,
			retiro_en_local: true
		});

		assert.equal(res.success, true);
		if (res.success) {
			assert.equal(res.data.cuit, '30-71445566-2');
			assert.equal(res.data.email, 'ventas@electrosur.com.ar');
			assert.equal(res.data.cbu_cvu, '0070012320000014589210');
			assert.equal(res.data.envio_en_el_dia, true);
		}
	});

	it('permite omitir CUIT, email y CBU/CVU (campos opcionales)', () => {
		const res = proveedorCreateSchema.safeParse({
			razon_social: 'Ferretería de Barrio',
			cuit: '',
			rubro: 'Ferretería',
			que_vende: 'Tornillos y tarugos',
			zona: 'CABA · Flores',
			email: '',
			cbu_cvu: ''
		});

		assert.equal(res.success, true);
		if (res.success) {
			assert.equal(res.data.cuit, null);
			assert.equal(res.data.email, null);
			assert.equal(res.data.cbu_cvu, null);
			assert.equal(res.data.envio_en_el_dia, false);
		}
	});

	it('rechaza CBU/CVU que no tenga exactamente 22 dígitos numéricos', () => {
		const corto = proveedorCreateSchema.safeParse({
			razon_social: 'Test',
			rubro: 'Electricidad',
			que_vende: 'Cables',
			zona: 'CABA',
			cbu_cvu: '1234567890'
		});
		assert.equal(corto.success, false);

		const letras = proveedorUpdateSchema.safeParse({
			cbu_cvu: '007001232000001458921A'
		});
		assert.equal(letras.success, false);
	});
});
