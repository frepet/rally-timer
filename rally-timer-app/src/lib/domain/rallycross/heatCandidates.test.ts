import { expect, it } from 'vitest';

import type { HeatResult } from './heat';
import { heatCandidates } from './heatCandidates';

const participant = (driver_id: number) => ({
	driver_id,
	driver_name: `D${driver_id}`,
	class_id: 1,
	class_name: 'A'
});
const result = (driver_id: number, heat_number: number, over: Partial<HeatResult>): HeatResult => ({
	...participant(driver_id),
	tag: `T${driver_id}`,
	heat_number,
	laps: [],
	lap_count: 0,
	total_ms: null,
	best_lap_ms: null,
	finished: true,
	laps_down: null,
	dnf: false,
	dnf_time_ms: null,
	manual_position: null,
	...over
});

it('puts those who have raced first, in the order of the standings', () => {
	const candidates = heatCandidates([1, 2, 3, 4].map(participant), [
		result(3, 1, { total_ms: 90_000, lap_count: 4, laps_down: 0 }),
		result(2, 1, { total_ms: 95_000, lap_count: 4, laps_down: 0 }),
		result(3, 2, { total_ms: 80_000, lap_count: 4, laps_down: 0 })
	]);
	expect(candidates.map(({ driver_id, heat_count }) => [driver_id, heat_count])).toEqual([
		[3, 2],
		[2, 1],
		[1, 0],
		[4, 0]
	]);
	expect(candidates[0]).toMatchObject({ best_total_ms: 80_000, best_total_laps: 4 });
	expect(candidates[2]).toMatchObject({ best_total_ms: null, best_total_laps: null });
});

it('counts a heat whose order was entered by hand', () => {
	const [candidate] = heatCandidates([participant(1)], [result(1, 1, { manual_position: 1 })]);
	expect(candidate).toMatchObject({ heat_count: 1, best_total_ms: null });
});

it('leaves out drivers who raced but are no longer in the event', () => {
	expect(heatCandidates([participant(1)], [result(2, 1, {})])).toMatchObject([{ driver_id: 1 }]);
});
