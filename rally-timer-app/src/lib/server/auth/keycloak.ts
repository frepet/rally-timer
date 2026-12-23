import { error, type RequestEvent } from '@sveltejs/kit';
import { createRemoteJWKSet, type JWTPayload, jwtVerify } from 'jose';
import { env } from '$env/dynamic/private';
import { env as publicEnv } from '$env/dynamic/public';

import {
	ADMIN_ROLE,
	DEFAULT_CLIENT_ID,
	DEFAULT_KEYCLOAK_REALM,
	DEFAULT_KEYCLOAK_URL
} from '$lib/auth/keycloakDefaults';

import { isAuthSkipped } from './skipAuth';

/** Keycloak client this deployment logs in through; shared with the browser. */
export function getClientId(): string {
	return publicEnv.PUBLIC_KEYCLOAK_CLIENT_ID || DEFAULT_CLIENT_ID;
}

let cachedIssuer: string | undefined;
let cachedJwks: ReturnType<typeof createRemoteJWKSet> | undefined;

function getIssuer(): string {
	cachedIssuer ??= `${env.KEYCLOAK_BASE || DEFAULT_KEYCLOAK_URL}/realms/${env.KEYCLOAK_REALM || DEFAULT_KEYCLOAK_REALM}`;
	return cachedIssuer;
}

function getJwks(): ReturnType<typeof createRemoteJWKSet> {
	cachedJwks ??= createRemoteJWKSet(new URL(`${getIssuer()}/protocol/openid-connect/certs`));
	return cachedJwks;
}

export type KCPayload = JWTPayload & {
	preferred_username?: string;
	realm_access?: { roles?: string[] };
	resource_access?: Record<string, { roles?: string[] }>;
	scope?: string;
	azp?: string;
	aud?: string | string[];
	iss?: string;
};

export async function verifyJwt(token: string): Promise<KCPayload> {
	const { payload } = await jwtVerify(token, getJwks(), {
		issuer: getIssuer(),
		// Pin Keycloak's RSA signing algorithm — defence-in-depth against
		// algorithm-substitution even though jose's JWKS resolver already
		// rejects 'none' and HMAC algorithms.
		algorithms: ['RS256']
	});
	const p = payload as KCPayload;
	// Signature + issuer alone accept tokens minted for ANY client in the
	// realm. Keycloak sets azp to the requesting client, so require it.
	const clientId = getClientId();
	if (p.azp !== clientId) {
		throw new Error(`Token was not issued for client ${clientId}`);
	}
	return p;
}

export function hasRealmRole(p: KCPayload, role: string): boolean {
	return !!p.realm_access?.roles?.includes(role);
}

export function hasClientRole(p: KCPayload, clientId: string, role: string): boolean {
	return !!p.resource_access?.[clientId]?.roles?.includes(role);
}

const BEARER_PREFIX = 'Bearer ';

/** Extract Bearer token or return null */
export function getBearer(event: RequestEvent): string | null {
	const auth = event.request.headers.get('authorization') || '';
	return auth.startsWith(BEARER_PREFIX) ? auth.slice(BEARER_PREFIX.length) : null;
}

type AdminCheck = { ok: false; status: number; msg: string } | { ok: true; payload: KCPayload };

/** Whether the request comes from an admin, and if not how to answer it. */
export async function requireAdmin(event: RequestEvent): Promise<AdminCheck> {
	const token = getBearer(event);
	if (!token) return { ok: false, status: 401, msg: 'Missing Bearer token' };

	try {
		const p = await verifyJwt(token);

		// Accept either the client role <client>:admin or a realm admin role
		const ok = hasClientRole(p, getClientId(), ADMIN_ROLE) || hasRealmRole(p, ADMIN_ROLE);

		if (!ok) return { ok: false, status: 403, msg: 'Admins only' };

		return { ok: true, payload: p };
	} catch {
		return { ok: false, status: 401, msg: 'Invalid or expired token' };
	}
}

/** Guards admin-only endpoints: call it before anything else. */
export async function throwIfNotAdmin(event: RequestEvent): Promise<void> {
	if (isAuthSkipped()) return;
	const r = await requireAdmin(event);
	if (!r.ok) {
		throw error(r.status, r.msg);
	}
}
