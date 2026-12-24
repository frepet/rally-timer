import { describe, expect, it } from 'vitest';

import type { HeatResult } from './heat';
import { buildOverallLeaderboard } from './overallLeaderboard';
import { compareBestTotals, compareStandings, heatPoints } from './standingsRules';
import { buildRallycrossSubmission } from './submission';
import { buildRxDisplayFromSubmission } from './submittedDisplay';

describe('heatPoints', () => {
	it('gives one point per starter to the winner, one less to the next, none to a DNF', () => {
		expect(heatPoints([{ dnf: false }, { dnf: false }, { dnf: true }])).toEqual([3, 2, 0]);
	});
});

describe('compareBestTotals', () => {
	it('puts more laps first, then the faster time, then drivers without one', () => {
		const totals = [
			{ best_total_ms: null, best_total_laps: null },
			{ best_total_ms: 50, best_total_laps: 3 },
			{ best_total_ms: 90, best_total_laps: 4 },
			{ best_total_ms: 80, best_total_laps: 4 }
		];
		expect(totals.sort(compareBestTotals).map((total) => total.best_total_ms)).toEqual([
			80,
			90,
			50,
			null
		]);
	});
});

describe('compareStandings', () => {
	it('falls back on the name when points and best total are equal', () => {
		const standing = (driver_name: string) => ({
			driver_name,
			total_points: 2,
			best_total_ms: null,
			best_total_laps: null,
			best_position: 1
		});
		expect(compareStandings(standing('Ada'), standing('Bo'))).toBeLessThan(0);
	});
});

/** `ms` null is a DNF. */
const result = (heat_number: number, driver_id: number, name: string, ms: number | null) => ({
	driver_id,
	driver_uuid: `uuid-${driver_id}`,
	driver_name: name,
	class_id: 1,
	class_name: 'A',
	tag: `T${driver_id}`,
	heat_number,
	laps: ms === null ? [] : [ms / 2, ms / 2],
	lap_count: ms === null ? 0 : 2,
	total_ms: ms,
	best_lap_ms: ms === null ? null : ms / 2,
	finished: ms !== null,
	laps_down: ms === null ? null : 0,
	dnf: ms === null,
	dnf_time_ms: null,
	manual_position: null
});

describe('submitting an event', () => {
	it('keeps the standings as they were, also for DNFs, ties and drivers with the same name', () => {
		const heats: (HeatResult & { driver_uuid: string })[] = [
			result(1, 1, 'Sam', 60_000),
			result(1, 2, 'Bo', 70_000),
			result(1, 3, 'Zoe', null),
			result(2, 4, 'Sam', 50_000),
			result(2, 5, 'Di', 65_000),
			result(2, 7, 'Al', null),
			result(2, 6, 'Ed', null)
		];
		const live = buildOverallLeaderboard(heats);
		const submitted = buildRxDisplayFromSubmission(buildRallycrossSubmission(heats)).standings;

		expect(submitted.map((s) => [s.driver_uuid, s.total_points])).toEqual(
			live.map((s) => [`uuid-${s.driver_id}`, s.total_points])
		);
		expect(live.map((s) => s.driver_id)).toEqual([4, 1, 5, 2, 7, 3, 6]);
	});
});
