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
	// keep raw role buckets so you can debug easily
	realmRoles = $state<string[]>([]);
	clientRoles = $state<string[]>([]); // roles of THIS client
	readonly isAdmin = $derived(this.clientRoles.includes(ADMIN_ROLE));
}

export const auth = new AuthState();

const MIN_TOKEN_VALIDITY_SECONDS = 30;
/** Makes `updateToken` refresh even a token that is still valid. */
const FORCE_REFRESH = -1;

const KC_TOKEN_KEY = 'kc_token';
const KC_REFRESH_KEY = 'kc_refresh_token';

function updateAuth(): void {
	auth.isAuthenticated = true;
	auth.token = keycloak.token ?? null;
	auth.realmRoles = keycloak.realmAccess?.roles ?? [];
	auth.clientRoles = keycloak.resourceAccess?.[keycloak.clientId!]?.roles ?? [];
	if (keycloak.token) localStorage.setItem(KC_TOKEN_KEY, keycloak.token);
	if (keycloak.refreshToken) localStorage.setItem(KC_REFRESH_KEY, keycloak.refreshToken);
}

function clearStorage(): void {
	localStorage.removeItem(KC_TOKEN_KEY);
	localStorage.removeItem(KC_REFRESH_KEY);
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
			try {
				await keycloak.updateToken(FORCE_REFRESH);
				updateAuth();
			} catch {
				// Refresh token expired or revoked — reset adapter state so
				// kcFetch won't see authenticated=true with an unusable token
				clearStorage();
				keycloak.clearToken();
			}
		} else {
			// No stored tokens — initialise without redirect; user can click Login.
			// init() still processes an auth code in the URL if returning from a login redirect.
			await keycloak.init({ pkceMethod: 'S256' });
			if (keycloak.authenticated) {
				updateAuth();
			}
		}

		keycloak.onTokenExpired = async () => {
			try {
				await keycloak.updateToken(MIN_TOKEN_VALIDITY_SECONDS);
				updateAuth();
			} catch {
				clearStorage();
				auth.isAuthenticated = false;
				auth.token = null;
			}
		};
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
