import { keycloak } from '$lib/stores/auth.svelte';

const MIN_TOKEN_VALIDITY_SECONDS = 30;

/** `fetch` as the logged-in user, if there is one. */
export async function kcFetch(input: RequestInfo, init: RequestInit = {}): Promise<Response> {
	// Ensure the token is fresh.
	// If refresh fails, clear the stale state and proceed unauthenticated —
	// calling keycloak.login() here would redirect the page and break data fetches
	// for non-admin viewers whose session expired (e.g. admin logged out elsewhere).
	if (keycloak.authenticated) {
		await keycloak.updateToken(MIN_TOKEN_VALIDITY_SECONDS).catch(() => {
			keycloak.clearToken();
		});
	}

	const headers = new Headers(init.headers || {});
	if (keycloak.token) {
		headers.set('Authorization', `Bearer ${keycloak.token}`);
	}

	return fetch(input, { ...init, headers });
}
