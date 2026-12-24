import { beforeEach, describe, expect, it, vi } from 'vitest';

import { kcFetch } from '$lib/api/kcFetch';
import { ADMIN_ROLE, type TokenRoles } from '$lib/auth/adminRole';
import { DEFAULT_CLIENT_ID } from '$lib/auth/keycloakDefaults';

import { auth, initKeycloak, keycloak, refreshToken } from './auth.svelte';

const adapter = vi.hoisted(() => ({
	clientId: '',
	authenticated: false,
	token: undefined as string | undefined,
	refreshToken: undefined as string | undefined,
	tokenParsed: undefined as TokenRoles | undefined,
	init: vi.fn(),
	updateToken: vi.fn(),
	clearToken: vi.fn(),
	onTokenExpired: undefined as (() => unknown) | undefined
}));
vi.mock('keycloak-js', () => ({
	default: class {
		constructor() {
			return adapter;
		}
	}
}));

const stored = new Map<string, string>();
vi.stubGlobal('localStorage', {
	getItem: (key: string) => stored.get(key) ?? null,
	setItem: (key: string, value: string) => stored.set(key, value),
	removeItem: (key: string) => stored.delete(key)
});
const fetched = vi.fn(async (_input: string, _init: RequestInit) => new Response('{}'));
vi.stubGlobal('fetch', fetched);

const refusal = Object.assign(new Error('refused'), {
	response: new Response(null, { status: 400 })
});

beforeEach(async () => {
	vi.clearAllMocks();
	stored.clear();
	Object.assign(adapter, {
		clientId: DEFAULT_CLIENT_ID,
		authenticated: true,
		token: 'first',
		refreshToken: 'refresh-first',
		tokenParsed: { resource_access: { [DEFAULT_CLIENT_ID]: { roles: [ADMIN_ROLE] } } }
	});
	adapter.updateToken.mockResolvedValue(false);
	adapter.clearToken.mockImplementation(async () => {
		Object.assign(adapter, { authenticated: false, token: undefined, refreshToken: undefined });
	});
	await initKeycloak();
});

describe('refreshToken', () => {
	it('starts out logged in as admin', () => {
		expect([auth.isAuthenticated, auth.isAdmin, auth.token]).toEqual([true, true, 'first']);
	});

	it('stores the new tokens, so that a reload continues with them', async () => {
		adapter.updateToken.mockImplementation(async () => {
			Object.assign(adapter, { token: 'second', refreshToken: 'refresh-second' });
			return true;
		});
		await refreshToken();
		expect(auth.token).toBe('second');
		expect([...stored.values()]).toEqual(['second', 'refresh-second']);
	});

	it('logs out completely when the session is refused', async () => {
		adapter.updateToken.mockRejectedValue(refusal);
		await keycloak.onTokenExpired?.();
		expect([auth.isAuthenticated, auth.isAdmin, auth.token]).toEqual([false, false, null]);
		expect(stored.size).toBe(0);
	});

	it('keeps the session when the login server cannot be reached', async () => {
		adapter.updateToken.mockRejectedValue(new TypeError('Failed to fetch'));
		await refreshToken();
		expect(auth.isAdmin).toBe(true);
		expect(stored.size).toBe(2);
	});
});

describe('kcFetch', () => {
	const authorization = (): string | null =>
		(fetched.mock.lastCall?.[1].headers as Headers).get('Authorization');

	it('sends the token', async () => {
		await kcFetch('/api/driver');
		expect(authorization()).toBe('Bearer first');
	});

	it('goes on without a token when the session has ended', async () => {
		adapter.updateToken.mockRejectedValue(refusal);
		await kcFetch('/api/driver');
		expect(authorization()).toBeNull();
		expect(auth.isAdmin).toBe(false);
	});
});
