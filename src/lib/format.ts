export type BadgeVariant = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

export function formatDate(isoDate: string | null | undefined): string {
	if (!isoDate) return '—';
	const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
	if (!match) return isoDate;
	return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatDateTime(isoTimestamp: string | null | undefined): string {
	if (!isoTimestamp) return '—';
	const date = new Date(isoTimestamp);
	if (Number.isNaN(date.getTime())) return isoTimestamp;
	return new Intl.DateTimeFormat('es-AR', {
		dateStyle: 'short',
		timeStyle: 'short',
		timeZone: 'America/Argentina/Buenos_Aires'
	}).format(date);
}

export function todayBuenosAiresInput(): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: 'America/Argentina/Buenos_Aires',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(new Date());
}

const ESTADO_META: Record<string, { label: string; variant: BadgeVariant }> = {
	activo: { label: 'Activo', variant: 'success' },
	inactivo: { label: 'Inactivo', variant: 'neutral' },
	licencia: { label: 'Licencia', variant: 'warning' },
	disponible: { label: 'Disponible', variant: 'success' },
	asignada: { label: 'Asignada', variant: 'info' },
	mantenimiento: { label: 'Mantenimiento', variant: 'warning' },
	baja: { label: 'Baja', variant: 'danger' },
	pendiente: { label: 'Pendiente', variant: 'info' },
	finalizada: { label: 'Finalizada', variant: 'success' },
	suspendida: { label: 'Suspendida', variant: 'danger' }
};

export function getEstadoMeta(estado: string): { label: string; variant: BadgeVariant } {
	return ESTADO_META[estado] ?? { label: estado, variant: 'neutral' };
}
