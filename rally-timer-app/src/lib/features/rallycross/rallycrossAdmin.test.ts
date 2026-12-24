import { expect, it, vi } from 'vitest';

import type { LiveHeatResponse } from '$lib/contracts/rallycross';

import { RallycrossAdmin } from './rallycrossAdmin.svelte';

const answers = vi.hoisted(() => new Map<string, unknown>());
vi.mock('$lib/api/apiClient', () => ({
	api: {},
	eventApi: () => ({ get: async (path: string) => answers.get(path) })
}));

const heat = (id: number, closed_at: number | null) => ({
	id,
	number: id,
	required_laps: 3,
	started_at: 1,
	closed_at,
	drivers: []
});
const result = (driver_name: string, heat_number: number) => ({
	driver_name,
	heat_number,
	laps: [],
	finished: true
});

function serve(heats: ReturnType<typeof heat>[], live: LiveHeatResponse): void {
	answers.set('/api/rallycross', { gate_id: null, heats, active_heat: live.heat });
	answers.set('/api/rallycross/live', live);
	answers.set('/api/rallycross/leaderboard', [
		{ heat_results: [result('closed 1', 1), result('closed 2', 2)] }
	]);
	answers.set('/api/rallycross/suggest-heat', { candidates: [], groups: [] });
}

it('has the running heat with its results so far as the latest heat', async () => {
	const live = {
		heat: heat(3, null),
		results: [result('running', 3)]
	} as unknown as LiveHeatResponse;
	serve([heat(1, 5), heat(2, 6), heat(3, null)], live);
	const rallycross = new RallycrossAdmin(1);
	await rallycross.refresh();
	expect(rallycross.latestHeat).toMatchObject({
		id: 3,
		closed: false,
		results: [{ driver_name: 'running' }]
	});
	expect(rallycross.canSubmit).toBe(false);
});

it('falls back to the heat that was closed last', async () => {
	serve([heat(1, 5), heat(2, 6)], { heat: null, results: [] });
	const rallycross = new RallycrossAdmin(1);
	expect(rallycross.latestHeat).toBeNull();
	await rallycross.refresh();
	expect(rallycross.latestHeat).toMatchObject({
		id: 2,
		closed: true,
		results: [{ driver_name: 'closed 2' }]
	});
	expect(rallycross.canSubmit).toBe(true);
});
