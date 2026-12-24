import { keycloak, refreshToken } from '$lib/stores/auth.svelte';

/**
 * `fetch` as the logged-in user, if there is one. A session that has ended does
 * not redirect to the login page: the result pages work without one.
 */
export async function kcFetch(input: RequestInfo, init: RequestInit = {}): Promise<Response> {
	if (keycloak.authenticated) await refreshToken();
	const headers = new Headers(init.headers);
	if (keycloak.token) headers.set('Authorization', `Bearer ${keycloak.token}`);
	return fetch(input, { ...init, headers });
}
