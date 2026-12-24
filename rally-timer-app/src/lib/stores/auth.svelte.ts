import Keycloak from 'keycloak-js';
import { env } from '$env/dynamic/public';

import {
	ADMIN_ROLE,
	DEFAULT_CLIENT_ID,
	DEFAULT_KEYCLOAK_REALM,
	DEFAULT_KEYCLOAK_URL
} from '$lib/auth/keycloakDefaults';

export const keycloak = new Keycloak({
	url: env.PUBLIC_KEYCLOAK_URL || DEFAULT_KEYCLOAK_URL,
	realm: env.PUBLIC_KEYCLOAK_REALM || DEFAULT_KEYCLOAK_REALM,
	clientId: env.PUBLIC_KEYCLOAK_CLIENT_ID || DEFAULT_CLIENT_ID
});

class AuthState {
	isAuthenticated = $state(false);
	token = $state<string | null>(null);
	/** Roles for this app; others the user has are left out. */
	clientRoles = $state<string[]>([]);
	readonly isAdmin = $derived(this.clientRoles.includes(ADMIN_ROLE));
}

export const auth = new AuthState();

const MIN_TOKEN_VALIDITY_SECONDS = 30;
/** Makes `updateToken` refresh even a token that is still valid. */
const FORCE_REFRESH = -1;

const HTTP_SERVER_ERROR = 500;

const KC_TOKEN_KEY = 'kc_token';
const KC_REFRESH_KEY = 'kc_refresh_token';

function updateAuth(): void {
	auth.isAuthenticated = true;
	auth.token = keycloak.token ?? null;
	auth.clientRoles = keycloak.resourceAccess?.[keycloak.clientId!]?.roles ?? [];
	if (keycloak.token) localStorage.setItem(KC_TOKEN_KEY, keycloak.token);
	if (keycloak.refreshToken) localStorage.setItem(KC_REFRESH_KEY, keycloak.refreshToken);
}

function clearStorage(): void {
	localStorage.removeItem(KC_TOKEN_KEY);
	localStorage.removeItem(KC_REFRESH_KEY);
}

/** Whether a refresh failed because the session is over, not because of the network. */
function isRefused(e: unknown): boolean {
	if (!keycloak.refreshToken) return true;
	const { response } = e as { response?: Response };
	return response !== undefined && response.status < HTTP_SERVER_ERROR;
}

/** Forgets a session that the login server no longer accepts. */
function endSession(): void {
	clearStorage();
	auth.isAuthenticated = false;
	auth.token = null;
	auth.clientRoles = [];
}

/**
 * Makes sure the token is valid a little longer. When the login server refuses,
 * the user is logged out here too; when it can't be reached, the session is
 * kept and the next request tries again.
 */
export async function refreshToken(minValiditySeconds = MIN_TOKEN_VALIDITY_SECONDS): Promise<void> {
	try {
		if (await keycloak.updateToken(minValiditySeconds)) updateAuth();
	} catch (e) {
		if (!isRefused(e)) return;
		await keycloak.clearToken();
		endSession();
	}
}

export async function initKeycloak(): Promise<void> {
	if (env.PUBLIC_SKIP_AUTH === 'true') {
		auth.isAuthenticated = true;
		auth.clientRoles = [ADMIN_ROLE];
		return;
	}
	try {
		const storedToken = localStorage.getItem(KC_TOKEN_KEY) ?? undefined;
		const storedRefreshToken = localStorage.getItem(KC_REFRESH_KEY) ?? undefined;

		if (storedToken && storedRefreshToken) {
			// Restore session from stored tokens — keycloak treats this as authenticated
			await keycloak.init({
				pkceMethod: 'S256',
				token: storedToken,
				refreshToken: storedRefreshToken
			});
			await refreshToken(FORCE_REFRESH);
		} else {
			// No stored tokens — initialise without redirect; user can click Login.
			// init() still processes an auth code in the URL if returning from a login redirect.
			await keycloak.init({ pkceMethod: 'S256' });
			if (keycloak.authenticated) {
				updateAuth();
			}
		}

		keycloak.onTokenExpired = () => refreshToken();
	} catch (e) {
		console.error('Keycloak init error', e);
	}
}

export function login(): void {
	keycloak.login();
}
export function logout(): void {
	clearStorage();
	keycloak.logout();
}
