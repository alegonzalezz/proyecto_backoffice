import { dev } from '$app/env';
import { env as workerEnv } from 'cloudflare:workers';
import type { Handle } from '@sveltejs/kit/hooks';
import { ACCESS_LOGOUT_PATH, extractAccessJwt, verifyAccessRequest } from '#lib/server/access.ts';
import { applySecurityHeaders } from '#lib/server/security.ts';

function unauthorizedResponse(message: string, status = 401): Response {
	return applySecurityHeaders(
		new Response(message, {
			status,
			headers: {
				'Content-Type': 'text/plain; charset=utf-8',
				'Cache-Control': 'no-store'
			}
		}),
		{ includeHsts: !dev }
	);
}

export const handle: Handle = async ({ event, resolve }) => {
	const env = workerEnv as Cloudflare.Env | undefined;
	const incomingJwt = extractAccessJwt(event.request);
	const includeHsts = !dev && event.url.protocol === 'https:';

	// Bypass permitido ÚNICAMENTE en desarrollo local y solo si no se envió un JWT explícito
	if (dev && env?.DEV_BYPASS_ACCESS === 'true' && !incomingJwt) {
		event.locals.user = {
			email: env.DEV_USER_EMAIL?.trim() || 'dev@local',
			iat: Math.floor(Date.now() / 1000)
		};
		const response = await resolve(event);
		return applySecurityHeaders(response, { includeHsts: false });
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
		return applySecurityHeaders(
			new Response(null, {
				status: 302,
				headers: {
					Location: ACCESS_LOGOUT_PATH,
					'Cache-Control': 'no-store'
				}
			}),
			{ includeHsts }
		);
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
	return applySecurityHeaders(response, { includeHsts });
};
