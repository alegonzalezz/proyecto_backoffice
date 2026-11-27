export const BUENOS_AIRES_TZ = 'America/Argentina/Buenos_Aires';
export const ACCESS_LOGOUT_PATH = '/cdn-cgi/access/logout';

const JWKS_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutos por isolate
const CLOCK_SKEW_SECONDS = 60;

export interface AccessJwk extends JsonWebKey {
	kid?: string;
	kty?: string;
	alg?: string;
	use?: string;
	n?: string;
	e?: string;
}

export interface AccessJwksResponse {
	keys?: AccessJwk[];
}

export interface AccessJwtPayload {
	aud?: string | string[];
	email?: string;
	exp?: number;
	iat?: number;
	nbf?: number;
	iss?: string;
	sub?: string;
	type?: string;
}

export interface AccessVerifyConfig {
	teamDomain: string;
	aud: string;
	/** Reloj inyectable para pruebas con reloj simulado */
	nowMs?: number;
	/** Fetch inyectable para pruebas de JWKS */
	fetchFn?: typeof fetch;
}

export type AccessVerifyResult =
	| { status: 'valid'; email: string; iat: number; exp: number }
	| { status: 'missing'; reason: string }
	| { status: 'invalid'; reason: string }
	| { status: 'midnight_expired'; email: string; iat: number; iatDay: string; today: string };

interface CachedJwks {
	fetchedAt: number;
	keysByKid: Map<string, CryptoKey>;
}

const jwksCache = new Map<string, CachedJwks>();

export function clearJwksCache(): void {
	jwksCache.clear();
}

export function normalizeTeamDomain(domain: string): string {
	return domain.trim().replace(/\/+$/, '');
}

/**
 * Devuelve la fecha calendario `YYYY-MM-DD` en zona horaria America/Argentina/Buenos_Aires.
 */
export function getBuenosAiresDateKey(epochMs: number): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: BUENOS_AIRES_TZ,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(new Date(epochMs));
}

/**
 * Verifica que el `iat` del JWT pertenezca al mismo día calendario que `nowMs` en Buenos Aires.
 * Las sesiones emitidas en un día anterior vencen a las 00:00:00 (23:59:59 del día de emisión).
 */
export function isSessionFromTodayBuenosAires(iatSeconds: number, nowMs = Date.now()): boolean {
	return getBuenosAiresDateKey(iatSeconds * 1000) === getBuenosAiresDateKey(nowMs);
}

function base64UrlToUint8Array(segment: string): Uint8Array<ArrayBuffer> {
	const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
	const padding = (4 - (normalized.length % 4)) % 4;
	const padded = normalized + '='.repeat(padding);
	const binary = atob(padded);
	const buffer = new ArrayBuffer(binary.length);
	const bytes = new Uint8Array(buffer);
	for (let i = 0; i < binary.length; i += 1) {
		bytes[i] = binary.charCodeAt(i);
	}
	return bytes;
}

function decodeJwtJson<T>(segment: string): T | null {
	try {
		const bytes = base64UrlToUint8Array(segment);
		const json = new TextDecoder().decode(bytes);
		return JSON.parse(json) as T;
	} catch {
		return null;
	}
}

export function extractAccessJwt(request: Request): string | null {
	const headerJwt = request.headers.get('Cf-Access-Jwt-Assertion')?.trim();
	if (headerJwt) return headerJwt;

	const cookieHeader = request.headers.get('cookie');
	if (!cookieHeader) return null;

	for (const part of cookieHeader.split(';')) {
		const trimmed = part.trim();
		if (trimmed.startsWith('CF_Authorization=')) {
			const token = trimmed.slice('CF_Authorization='.length).trim();
			if (token) return token;
		}
	}

	return null;
}

async function fetchJwksKeys(
	teamDomain: string,
	fetchFn: typeof fetch
): Promise<Map<string, CryptoKey>> {
	const certsUrl = `${teamDomain}/cdn-cgi/access/certs`;
	const response = await fetchFn(certsUrl, {
		headers: { Accept: 'application/json' }
	});

	if (!response.ok) {
		throw new Error(`Error al consultar JWKS de Cloudflare Access (${response.status}).`);
	}

	const body = (await response.json()) as AccessJwksResponse;
	const keysByKid = new Map<string, CryptoKey>();

	for (const jwk of body.keys ?? []) {
		if (!jwk.kid || jwk.kty !== 'RSA') continue;
		const cryptoKey = await crypto.subtle.importKey(
			'jwk',
			jwk,
			{ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
			false,
			['verify']
		);
		keysByKid.set(jwk.kid, cryptoKey);
	}

	return keysByKid;
}

async function getVerificationKey(
	teamDomain: string,
	kid: string,
	nowMs: number,
	fetchFn: typeof fetch
): Promise<CryptoKey | null> {
	const cached = jwksCache.get(teamDomain);
	if (cached && nowMs - cached.fetchedAt < JWKS_CACHE_TTL_MS) {
		const found = cached.keysByKid.get(kid);
		if (found) return found;
	}

	// Refresca JWKS si expiró la caché o si rotó la clave (kid desconocido)
	const freshKeys = await fetchJwksKeys(teamDomain, fetchFn);
	jwksCache.set(teamDomain, { fetchedAt: nowMs, keysByKid: freshKeys });
	return freshKeys.get(kid) ?? null;
}

export async function verifyAccessJwt(
	token: string,
	config: AccessVerifyConfig
): Promise<AccessVerifyResult> {
	const teamDomain = normalizeTeamDomain(config.teamDomain);
	const expectedAud = config.aud.trim();
	const nowMs = config.nowMs ?? Date.now();
	const fetchFn = config.fetchFn ?? fetch;

	const parts = token.split('.');
	if (parts.length !== 3) {
		return { status: 'invalid', reason: 'Token JWT con formato inválido.' };
	}

	const [headerB64, payloadB64, signatureB64] = parts;
	const header = decodeJwtJson<{ alg?: string; kid?: string }>(headerB64);
	const payload = decodeJwtJson<AccessJwtPayload>(payloadB64);

	if (!header || !payload) {
		return { status: 'invalid', reason: 'No se pudo decodificar el JWT.' };
	}

	if (header.alg !== 'RS256' || typeof header.kid !== 'string' || header.kid.length === 0) {
		return { status: 'invalid', reason: 'Algoritmo o kid de JWT no soportado.' };
	}

	let key: CryptoKey | null;
	try {
		key = await getVerificationKey(teamDomain, header.kid, nowMs, fetchFn);
	} catch {
		return { status: 'invalid', reason: 'No se pudieron obtener las claves públicas de Access.' };
	}

	if (!key) {
		return { status: 'invalid', reason: 'Clave de firma (kid) no reconocida.' };
	}

	let signatureValid: boolean;
	try {
		const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
		const signatureBytes = base64UrlToUint8Array(signatureB64);
		signatureValid = await crypto.subtle.verify(
			{ name: 'RSASSA-PKCS1-v1_5' },
			key,
			signatureBytes,
			signingInput
		);
	} catch {
		signatureValid = false;
	}

	if (!signatureValid) {
		return { status: 'invalid', reason: 'Firma criptográfica del JWT inválida.' };
	}

	// Validación de issuer (iss)
	if (typeof payload.iss !== 'string' || normalizeTeamDomain(payload.iss) !== teamDomain) {
		return { status: 'invalid', reason: 'Issuer (iss) del JWT no coincide con el team domain.' };
	}

	// Validación de audience (aud)
	const audList = Array.isArray(payload.aud)
		? payload.aud
		: typeof payload.aud === 'string'
			? [payload.aud]
			: [];
	if (!audList.includes(expectedAud)) {
		return { status: 'invalid', reason: 'Audience (aud) del JWT no autorizado.' };
	}

	// Validación de tiempos estándar (exp, nbf, iat)
	const nowSec = Math.floor(nowMs / 1000);
	if (typeof payload.exp !== 'number' || nowSec >= payload.exp) {
		return { status: 'invalid', reason: 'El JWT de Access está vencido.' };
	}

	if (typeof payload.nbf === 'number' && nowSec < payload.nbf - CLOCK_SKEW_SECONDS) {
		return { status: 'invalid', reason: 'El JWT de Access todavía no es válido (nbf).' };
	}

	if (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat)) {
		return { status: 'invalid', reason: 'El JWT no contiene fecha de emisión (iat).' };
	}

	if (payload.iat > nowSec + CLOCK_SKEW_SECONDS) {
		return { status: 'invalid', reason: 'El JWT tiene una fecha de emisión futura inválida.' };
	}

	const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
	if (!email) {
		return { status: 'invalid', reason: 'El JWT no contiene el email del usuario.' };
	}

	// Regla de medianoche en America/Argentina/Buenos_Aires:
	// Si la sesión se emitió en un día anterior al de hoy (hora Argentina), forzar re-login.
	const iatDay = getBuenosAiresDateKey(payload.iat * 1000);
	const today = getBuenosAiresDateKey(nowMs);
	if (iatDay !== today) {
		return {
			status: 'midnight_expired',
			email,
			iat: payload.iat,
			iatDay,
			today
		};
	}

	return {
		status: 'valid',
		email,
		iat: payload.iat,
		exp: payload.exp
	};
}

export async function verifyAccessRequest(
	request: Request,
	config: AccessVerifyConfig
): Promise<AccessVerifyResult> {
	const token = extractAccessJwt(request);
	if (!token) {
		return { status: 'missing', reason: 'Falta el token de autenticación de Cloudflare Access.' };
	}
	return verifyAccessJwt(token, config);
}
