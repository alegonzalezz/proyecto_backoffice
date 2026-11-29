import {
	calcCitaDurationHours,
	formatDiaConFecha,
	formatHorasCortas,
	getEstadoCitaReporteLabel,
	slugifyFilename,
	type CitasResumenMensual
} from '../citas-report.ts';
import { formatDateTime, formatHorasSemanales } from '../format.ts';

export interface ClientePdfData {
	razon_social: string;
	cuit: string;
	direccion: string | null;
	contacto: string;
	horas_semanales: number;
}

export interface CitaPdfRow {
	fecha: string;
	hora_inicio: string;
	hora_fin: string;
	estado: string;
	observaciones: string | null;
	comentario_estado: string | null;
	empleados: Array<{ nombre: string; apellido: string }>;
}

export interface ClienteCitasPdfInput {
	cliente: ClientePdfData;
	periodoLabel: string;
	periodoKey: string;
	citas: CitaPdfRow[];
	resumen: CitasResumenMensual;
}

/**
 * Genera y descarga el reporte PDF 100% del lado del cliente.
 * Usa imports dinámicos para no cargar `jspdf` en el bundle inicial ni en el Worker SSR.
 */
export async function downloadClienteCitasPdf(input: ClienteCitasPdfInput): Promise<void> {
	const [{ jsPDF }, { default: autoTable }] = await Promise.all([
		import('jspdf'),
		import('jspdf-autotable')
	]);

	const doc = new jsPDF({
		orientation: 'portrait',
		unit: 'mm',
		format: 'a4'
	});

	const pageWidth = doc.internal.pageSize.getWidth();
	const marginX = 14;

	// Barra superior corporativa (Stripe Navy + Electric Indigo)
	doc.setFillColor(28, 30, 84);
	doc.rect(0, 0, pageWidth, 24, 'F');
	doc.setFillColor(83, 58, 253);
	doc.rect(0, 24, pageWidth, 1.5, 'F');

	doc.setTextColor(255, 255, 255);
	doc.setFont('helvetica', 'bold');
	doc.setFontSize(15);
	doc.text('Reporte de Visitas y Horas', marginX, 11.5);

	doc.setFont('helvetica', 'normal');
	doc.setFontSize(9.5);
	doc.setTextColor(215, 224, 240);
	doc.text(`Período: ${input.periodoLabel}`, marginX, 18.5);

	const emitido = formatDateTime(new Date().toISOString());
	doc.setFontSize(8.5);
	doc.text(`Emitido: ${emitido}`, pageWidth - marginX, 18.5, { align: 'right' });

	// Bloque de datos del cliente
	let cursorY = 33;
	doc.setTextColor(13, 37, 61);
	doc.setFont('helvetica', 'bold');
	doc.setFontSize(13);
	doc.text(input.cliente.razon_social, marginX, cursorY);

	cursorY += 5.5;
	doc.setFont('helvetica', 'normal');
	doc.setFontSize(9.2);
	doc.setTextColor(71, 85, 105);

	const metaLine1 = `CUIT: ${input.cliente.cuit}   ·   Contacto: ${input.cliente.contacto}   ·   Compromiso: ${formatHorasSemanales(input.cliente.horas_semanales)}`;
	doc.text(metaLine1, marginX, cursorY);

	if (input.cliente.direccion) {
		cursorY += 5;
		doc.text(`Dirección: ${input.cliente.direccion}`, marginX, cursorY);
	}

	// Tarjetas resumen del período
	cursorY += 7;
	const cardGap = 4;
	const cardW = (pageWidth - marginX * 2 - cardGap * 3) / 4;
	const cardH = 16;

	const kpis = [
		{
			label: 'HS EFECTUADAS',
			value: formatHorasCortas(input.resumen.horasEfectuadas),
			accent: [14, 122, 72] as [number, number, number]
		},
		{
			label: 'HS PENDIENTES',
			value: formatHorasCortas(input.resumen.horasPendientes),
			accent: [83, 58, 253] as [number, number, number]
		},
		{
			label: 'EFECTUADAS',
			value: `${input.resumen.efectuadas} citas`,
			accent: [13, 37, 61] as [number, number, number]
		},
		{
			label: 'CANCELADAS',
			value: `${input.resumen.canceladas} citas`,
			accent: [217, 38, 82] as [number, number, number]
		}
	];

	kpis.forEach((kpi, idx) => {
		const x = marginX + idx * (cardW + cardGap);
		doc.setFillColor(246, 249, 252);
		doc.setDrawColor(227, 232, 238);
		doc.roundedRect(x, cursorY, cardW, cardH, 2, 2, 'FD');

		doc.setFont('helvetica', 'bold');
		doc.setFontSize(7);
		doc.setTextColor(100, 116, 141);
		doc.text(kpi.label, x + 3.5, cursorY + 5.5);

		doc.setFontSize(11);
		doc.setTextColor(...kpi.accent);
		doc.text(kpi.value, x + 3.5, cursorY + 12.2);
	});

	cursorY += cardH + 7;

	// Tabla de citas
	const rows = input.citas.map((cita) => {
		const hs = calcCitaDurationHours(cita.hora_inicio, cita.hora_fin);
		const empleadosTexto =
			cita.empleados.length > 0
				? cita.empleados.map((e) => `${e.apellido}, ${e.nombre}`).join('\n')
				: 'Sin asignar';

		const detallesPartes: string[] = [];
		if (cita.observaciones) detallesPartes.push(cita.observaciones);
		if (cita.comentario_estado) {
			const prefijo = cita.estado === 'suspendida' ? 'Motivo: ' : 'Comentario: ';
			detallesPartes.push(`${prefijo}${cita.comentario_estado}`);
		}

		const horasTexto = cita.estado === 'suspendida' ? '—' : formatHorasCortas(hs);

		return [
			formatDiaConFecha(cita.fecha),
			`${cita.hora_inicio}–${cita.hora_fin}`,
			getEstadoCitaReporteLabel(cita.estado),
			empleadosTexto,
			horasTexto,
			detallesPartes.join('\n') || '—'
		];
	});

	if (rows.length === 0) {
		doc.setFont('helvetica', 'italic');
		doc.setFontSize(10);
		doc.setTextColor(100, 116, 141);
		doc.text('No se registraron citas en el período seleccionado.', marginX, cursorY + 6);
	} else {
		autoTable(doc, {
			startY: cursorY,
			margin: { left: marginX, right: marginX, bottom: 20 },
			head: [['Día', 'Horario', 'Estado', 'Empleados', 'Hs', 'Observaciones / Comentario']],
			body: rows,
			foot: [
				[
					'TOTAL DEL PERÍODO',
					`${input.resumen.totalCitas} citas`,
					`${input.resumen.efectuadas} ef. / ${input.resumen.canceladas} canc.`,
					'Horas efectuadas:',
					formatHorasCortas(input.resumen.horasEfectuadas),
					input.resumen.horasPendientes > 0
						? `Pendientes por realizar: ${formatHorasCortas(input.resumen.horasPendientes)}`
						: 'Sin horas pendientes'
				]
			],
			theme: 'grid',
			styles: {
				font: 'helvetica',
				fontSize: 8.5,
				cellPadding: 2.8,
				textColor: [13, 37, 61],
				lineColor: [227, 232, 238],
				lineWidth: 0.2,
				valign: 'top'
			},
			headStyles: {
				fillColor: [28, 30, 84],
				textColor: [255, 255, 255],
				fontStyle: 'bold',
				fontSize: 8
			},
			footStyles: {
				fillColor: [242, 240, 255],
				textColor: [28, 30, 84],
				fontStyle: 'bold',
				fontSize: 8.5
			},
			alternateRowStyles: {
				fillColor: [249, 251, 253]
			},
			columnStyles: {
				0: { cellWidth: 26 },
				1: { cellWidth: 21 },
				2: { cellWidth: 20, fontStyle: 'bold' },
				3: { cellWidth: 37 },
				4: { cellWidth: 16, halign: 'right', fontStyle: 'bold' },
				5: { cellWidth: 'auto' }
			},
			didParseCell(hookData) {
				if (hookData.section === 'body' && hookData.column.index === 2) {
					const val = String(hookData.cell.raw ?? '');
					if (val === 'Efectuada') hookData.cell.styles.textColor = [14, 122, 72];
					else if (val === 'Cancelada') hookData.cell.styles.textColor = [217, 38, 82];
					else if (val === 'Pendiente') hookData.cell.styles.textColor = [83, 58, 253];
				}
			}
		});
	}

	// Numeración de páginas
	const totalPages = doc.getNumberOfPages();
	for (let p = 1; p <= totalPages; p += 1) {
		doc.setPage(p);
		const pageHeight = doc.internal.pageSize.getHeight();
		doc.setFont('helvetica', 'normal');
		doc.setFontSize(8);
		doc.setTextColor(120, 134, 156);
		doc.text(`Backoffice interno · ${input.cliente.razon_social}`, marginX, pageHeight - 9);
		doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 9, {
			align: 'right'
		});
	}

	const slug = slugifyFilename(input.cliente.razon_social) || 'cliente';
	doc.save(`reporte-citas-${slug}-${input.periodoKey}.pdf`);
}
