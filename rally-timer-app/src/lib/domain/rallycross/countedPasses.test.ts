import { expect, it } from 'vitest';

import { heatPassStatuses } from './countedPasses';
import type { HeatEntry } from './heat';

const entry = (driver_id: number, passes: number[]): HeatEntry => ({
	driver_id,
	driver_name: `Driver ${driver_id}`,
	class_id: 1,
	class_name: 'A',
	tag: `T${driver_id}`,
	ts_ms: 0,
	dnf: false,
	dnf_time_ms: null,
	passes,
	manual_position: null
});

const statuses = (entries: HeatEntry[], requiredLaps: number, cooldownMs: number) =>
	[...heatPassStatuses(entries, requiredLaps, cooldownMs).values()].map((passes) =>
		passes.map((pass) => pass.status)
	);

it('leaves out reads within the cooldown of the last counted one', () => {
	expect(statuses([entry(1, [10, 14, 20])], 5, 10)).toEqual([['counted', 'cooldown', 'counted']]);
});

it('counts no more laps than required', () => {
	expect(statuses([entry(1, [10, 20, 30])], 2, 5)).toEqual([
		['counted', 'counted', 'after-finish']
	]);
});

it("ends a lapped driver's heat at the first pass after the winner finished", () => {
	const winner = entry(1, [10, 20, 30]);
	const lapped = entry(2, [15, 31, 46]);
	expect(statuses([winner, lapped], 3, 5)[1]).toEqual(['counted', 'counted', 'after-finish']);
});
