import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const renderedAt = new Intl.DateTimeFormat('es-AR', {
		dateStyle: 'full',
		timeStyle: 'medium',
		timeZone: 'America/Argentina/Buenos_Aires'
	}).format(new Date());

	return {
		renderedAt
	};
};
