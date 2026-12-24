import { beforeEach, expect, it, vi } from 'vitest';

import { api } from '$lib/api/apiClient';

import { ChampionshipAdmin } from './championshipAdmin.svelte';

vi.mock('$lib/api/apiClient', () => ({ api: { get: vi.fn(), delete: vi.fn() } }));

const championship = (id: string, is_default = false) => ({
	id,
	name: id,
	created_at: 0,
	is_default
});
let stored = [championship('a'), championship('b', true)];

beforeEach(() => {
	stored = [championship('a'), championship('b', true)];
	vi.mocked(api.get).mockImplementation(async (path: string) => {
		if (path === '/api/championship') return stored;
		const id = path.split('/')[3];
		return path.endsWith('/standings') ? [{ driver_name: id }] : { rallies: [{ id }] };
	});
});

it('opens the default championship and keeps the selection on later loads', async () => {
	const admin = new ChampionshipAdmin();
	await admin.load();
	expect(admin.selected?.id).toBe('b');
	await admin.select('a');
	await admin.load();
	expect(admin.selected?.id).toBe('a');
	expect(admin.standings).toEqual([{ driver_name: 'a' }]);
});

it('selects another championship when the selected one is deleted', async () => {
	const admin = new ChampionshipAdmin();
	await admin.load('b');
	stored = [championship('a')];
	await admin.delete('b');
	expect(admin.selected?.id).toBe('a');
	expect(admin.events).toEqual([{ id: 'a' }]);
});

it('ignores a slow answer about a championship that is no longer selected', async () => {
	const admin = new ChampionshipAdmin();
	await admin.load();
	const slow = admin.select('a');
	const latest = admin.select('b');
	await Promise.all([slow, latest]);
	expect(admin.standings).toEqual([{ driver_name: 'b' }]);
});

it('shows nothing of the previous championship when the next one cannot be loaded', async () => {
	const admin = new ChampionshipAdmin();
	await admin.load();
	vi.mocked(api.get).mockRejectedValue(new Error('offline'));
	await expect(admin.select('a')).rejects.toThrow('offline');
	expect([admin.selected?.id, admin.events, admin.standings]).toEqual(['a', [], null]);
	expect(admin.loadFailed).toBe(true);
});

it('does not tell about a failure once another championship is selected', async () => {
	const admin = new ChampionshipAdmin();
	await admin.load();
	vi.mocked(api.get).mockRejectedValueOnce(new Error('offline'));
	const failing = admin.select('a');
	await Promise.all([failing, admin.select('b')]);
	expect(admin.loadFailed).toBe(false);
	expect(admin.events).toEqual([{ id: 'b' }]);
});
