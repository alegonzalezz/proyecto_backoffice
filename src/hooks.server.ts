import { dev } from '$app/env';
import { env as workerEnv } from 'cloudflare:workers';
import type { Handle } from '@sveltejs/kit/hooks';
import { ACCESS_LOGOUT_PATH, extractAccessJwt, verifyAccessRequest } from '#lib/server/access.ts';

function unauthorizedResponse(message: string, status = 401): Response {
	return new Response(message, {
		status,
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'no-store'
		}
	});
}

export const handle: Handle = async ({ event, resolve }) => {
	const env = workerEnv as Cloudflare.Env | undefined;
	const incomingJwt = extractAccessJwt(event.request);

	// Bypass permitido ÚNICAMENTE en desarrollo local y solo si no se envió un JWT explícito
	if (dev && env?.DEV_BYPASS_ACCESS === 'true' && !incomingJwt) {
		event.locals.user = {
			email: env.DEV_USER_EMAIL?.trim() || 'dev@local',
			iat: Math.floor(Date.now() / 1000)
		};
		return resolve(event);
	}

	const teamDomain = env?.CF_ACCESS_TEAM_DOMAIN?.trim();
	const aud = env?.CF_ACCESS_AUD?.trim();

	if (!teamDomain || !aud) {
		return unauthorizedResponse(
			'Acceso denegado: faltan las variables de Cloudflare Access en el servidor (CF_ACCESS_TEAM_DOMAIN / CF_ACCESS_AUD).',
			500
		);
	}

	const result = await verifyAccessRequest(event.request, { teamDomain, aud });

	if (result.status === 'midnight_expired') {
		return new Response(null, {
			status: 302,
			headers: {
				Location: ACCESS_LOGOUT_PATH,
				'Cache-Control': 'no-store'
			}
		});
	}

	if (result.status !== 'valid') {
		return unauthorizedResponse(
			'Acceso no autorizado. Iniciá sesión a través de Cloudflare Access.',
			401
		);
	}

	event.locals.user = {
		email: result.email,
		iat: result.iat
	};

	const response = await resolve(event);
	response.headers.set('Cache-Control', 'private, no-store');
	return response;
};
