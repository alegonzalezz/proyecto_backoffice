import assert from 'node:assert/strict';
import { before, beforeEach, describe, it } from 'node:test';
import {
	clearJwksCache,
	getBuenosAiresDateKey,
	isSessionFromTodayBuenosAires,
	verifyAccessJwt,
	verifyAccessRequest
} from '../src/lib/server/access.ts';

const TEAM_DOMAIN = 'https://solsoftgonzalez.cloudflareaccess.com';
const AUD = 'aud-test-backoffice-123';
const KID = 'test-key-1';

let privateKey: CryptoKey;
let publicJwk: JsonWebKey & { kid: string; alg: string; use: string };

function toBase64Url(input: string | Uint8Array): string {
	const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
	let binary = '';
	for (const b of bytes) binary += String.fromCharCode(b);
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function signJwt(
	payload: Record<string, unknown>,
	key: CryptoKey = privateKey,
	headerOverrides: Record<string, unknown> = {}
): Promise<string> {
	const header = { alg: 'RS256', typ: 'JWT', kid: KID, ...headerOverrides };
	const headerB64 = toBase64Url(JSON.stringify(header));
	const payloadB64 = toBase64Url(JSON.stringify(payload));
	const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
	const signature = await crypto.subtle.sign({ name: 'RSASSA-PKCS1-v1_5' }, key, signingInput);
	return `${headerB64}.${payloadB64}.${toBase64Url(new Uint8Array(signature))}`;
}

function mockFetchJwks(keys = [publicJwk]): typeof fetch {
	return async (input) => {
		const url = typeof input === 'string' ? input : input.toString();
		assert.equal(url, `${TEAM_DOMAIN}/cdn-cgi/access/certs`);
		return new Response(JSON.stringify({ keys }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' }
		});
	};
}

describe('Cloudflare Access JWT y regla de medianoche (hora Buenos Aires)', () => {
	before(async () => {
		const keyPair = await crypto.subtle.generateKey(
			{
				name: 'RSASSA-PKCS1-v1_5',
				modulusLength: 2048,
				publicExponent: new Uint8Array([1, 0, 1]),
				hash: 'SHA-256'
			},
			true,
			['sign', 'verify']
		);
		privateKey = keyPair.privateKey;
		const exported = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
		publicJwk = { ...exported, kid: KID, alg: 'RS256', use: 'sig' };
	});

	beforeEach(() => {
		clearJwksCache();
	});

	it('rechaza requests sin JWT de Access', async () => {
		const req = new Request('https://backoffice.solsoftgonzalez.com.ar/empleados');
		const result = await verifyAccessRequest(req, {
			teamDomain: TEAM_DOMAIN,
			aud: AUD,
			fetchFn: mockFetchJwks()
		});
		assert.equal(result.status, 'missing');
	});

	it('acepta JWT válido emitido hoy en hora Buenos Aires', async () => {
		// 2026-11-27 10:00:00 -03:00 (13:00:00 UTC)
		const iat = Math.floor(Date.parse('2026-11-27T10:00:00-03:00') / 1000);
		const exp = iat + 24 * 3600;
		const nowMs = Date.parse('2026-11-27T23:59:59-03:00');

		const token = await signJwt({
			iss: TEAM_DOMAIN,
			aud: [AUD],
			email: 'ale@solsoftgonzalez.com.ar',
			iat,
			exp
		});

		const req = new Request('https://backoffice.solsoftgonzalez.com.ar/', {
			headers: { 'Cf-Access-Jwt-Assertion': token }
		});

		const result = await verifyAccessRequest(req, {
			teamDomain: TEAM_DOMAIN,
			aud: AUD,
			nowMs,
			fetchFn: mockFetchJwks()
		});

		assert.equal(result.status, 'valid');
		if (result.status === 'valid') {
			assert.equal(result.email, 'ale@solsoftgonzalez.com.ar');
		}
	});

	it('invalida la sesión exactamente a las 00:00:00 del día siguiente (Buenos Aires) con reloj simulado', async () => {
		// Sesión emitida a las 23:59:58 hora Argentina (expira en 24h en Cloudflare Access)
		const iat = Math.floor(Date.parse('2026-11-27T23:59:58-03:00') / 1000);
		const exp = iat + 24 * 3600;

		const token = await signJwt({
			iss: TEAM_DOMAIN,
			aud: [AUD],
			email: 'ale@solsoftgonzalez.com.ar',
			iat,
			exp
		});

		// 1 segundo después: 23:59:59 del mismo día -> todavía válida
		const beforeMidnight = await verifyAccessJwt(token, {
			teamDomain: TEAM_DOMAIN,
			aud: AUD,
			nowMs: Date.parse('2026-11-27T23:59:59-03:00'),
			fetchFn: mockFetchJwks()
		});
		assert.equal(beforeMidnight.status, 'valid');

		// 2 segundos después: 00:00:00 del día siguiente (03:00:00 UTC) -> vencida por medianoche
		const atMidnight = await verifyAccessJwt(token, {
			teamDomain: TEAM_DOMAIN,
			aud: AUD,
			nowMs: Date.parse('2026-11-28T00:00:00-03:00'),
			fetchFn: mockFetchJwks()
		});
		assert.equal(atMidnight.status, 'midnight_expired');
		if (atMidnight.status === 'midnight_expired') {
			assert.equal(atMidnight.iatDay, '2026-11-27');
			assert.equal(atMidnight.today, '2026-11-28');
		}
	});

	it('maneja correctamente el cruce de medianoche UTC vs Buenos Aires (UTC-3)', () => {
		// 2026-11-27 22:30 hora Argentina == 2026-11-28 01:30 UTC (sigue siendo 27/11 en BA)
		const iat = Math.floor(Date.parse('2026-11-27T15:00:00-03:00') / 1000);
		const lateEveningBA = Date.parse('2026-11-28T01:30:00Z');
		assert.equal(getBuenosAiresDateKey(lateEveningBA), '2026-11-27');
		assert.equal(isSessionFromTodayBuenosAires(iat, lateEveningBA), true);

		// 2026-11-28 03:00:00Z == 2026-11-28 00:00:00 hora Argentina (ya es día siguiente)
		const midnightBA = Date.parse('2026-11-28T03:00:00Z');
		assert.equal(getBuenosAiresDateKey(midnightBA), '2026-11-28');
		assert.equal(isSessionFromTodayBuenosAires(iat, midnightBA), false);
	});

	it('rechaza JWT con audiencia (aud) incorrecta', async () => {
		const iat = Math.floor(Date.parse('2026-11-27T12:00:00-03:00') / 1000);
		const token = await signJwt({
			iss: TEAM_DOMAIN,
			aud: ['otra-app'],
			email: 'ale@solsoftgonzalez.com.ar',
			iat,
			exp: iat + 3600
		});

		const result = await verifyAccessJwt(token, {
			teamDomain: TEAM_DOMAIN,
			aud: AUD,
			nowMs: Date.parse('2026-11-27T12:05:00-03:00'),
			fetchFn: mockFetchJwks()
		});
		assert.equal(result.status, 'invalid');
	});

	it('rechaza JWT con firma adulterada', async () => {
		const iat = Math.floor(Date.parse('2026-11-27T12:00:00-03:00') / 1000);
		const token = await signJwt({
			iss: TEAM_DOMAIN,
			aud: [AUD],
			email: 'ale@solsoftgonzalez.com.ar',
			iat,
			exp: iat + 3600
		});

		const [h, , s] = token.split('.');
		const tamperedPayload = toBase64Url(
			JSON.stringify({
				iss: TEAM_DOMAIN,
				aud: [AUD],
				email: 'intruso@otro.com',
				iat,
				exp: iat + 3600
			})
		);

		const result = await verifyAccessJwt(`${h}.${tamperedPayload}.${s}`, {
			teamDomain: TEAM_DOMAIN,
			aud: AUD,
			nowMs: Date.parse('2026-11-27T12:05:00-03:00'),
			fetchFn: mockFetchJwks()
		});
		assert.equal(result.status, 'invalid');
	});

	it('rechaza JWT vencido por exp', async () => {
		const iat = Math.floor(Date.parse('2026-11-27T10:00:00-03:00') / 1000);
		const token = await signJwt({
			iss: TEAM_DOMAIN,
			aud: [AUD],
			email: 'ale@solsoftgonzalez.com.ar',
			iat,
			exp: iat + 60
		});

		const result = await verifyAccessJwt(token, {
			teamDomain: TEAM_DOMAIN,
			aud: AUD,
			nowMs: Date.parse('2026-11-27T10:05:00-03:00'),
			fetchFn: mockFetchJwks()
		});
		assert.equal(result.status, 'invalid');
	});
});
