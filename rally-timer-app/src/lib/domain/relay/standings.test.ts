import { describe, expect, it } from 'vitest';

import { buildRelayRace } from './buildRace';
import { driver, only, passes, rules, S, START, team } from './testFixtures';

describe('flag and finish', () => {
	it('finishes everyone at their next counted lap after the leader', () => {
		const race = buildRelayRace(
			[team(1, ['A']), team(2, ['A'])],
			[
				...passes(1, [
					['A', 30],
					['A', 60],
					['A', 90],
					['A', 120]
				]),
				...passes(2, [
					['A', 35],
					['A', 70],
					['A', 105],
					['A', 140]
				])
			],
			rules({ required_laps: 3 })
		);
		expect(race.flag_ms).toBe(START + 90 * S);
		expect(race.status).toBe('finished');
		expect(only(race, 1)).toMatchObject({
			position: 1,
			lap_count: 3,
			finished: true,
			total_ms: 90 * S,
			laps_down: 0
		});
		expect(only(race, 2)).toMatchObject({
			position: 2,
			lap_count: 3,
			finished: true,
			total_ms: 105 * S,
			gap_laps: 0,
			gap_ms: 15 * S
		});
	});

	it('a team crossing at the exact flag millisecond finishes', () => {
		const race = buildRelayRace(
			[team(1, ['A']), team(2, ['A'])],
			[
				...passes(1, [
					['A', 30],
					['A', 60]
				]),
				...passes(2, [
					['A', 60],
					['A', 90]
				])
			],
			rules({ required_laps: 2 })
		);
		expect(only(race, 2)).toMatchObject({ lap_count: 1, finished: true, laps_down: 1 });
	});

	it('a lapped team finishes a lap down at its next crossing', () => {
		const race = buildRelayRace(
			[team(1, ['A']), team(2, ['A'])],
			[
				...passes(1, [
					['A', 30],
					['A', 60],
					['A', 90]
				]),
				...passes(2, [
					['A', 50],
					['A', 100],
					['A', 150]
				])
			],
			rules({ required_laps: 3 })
		);
		expect(only(race, 2)).toMatchObject({
			lap_count: 2,
			finished: true,
			laps_down: 1,
			total_ms: 100 * S,
			gap_laps: 1,
			gap_ms: null
		});
	});

	it('a stint start after the flag is not a finish', () => {
		const race = buildRelayRace(
			[team(1, ['A']), team(2, ['A', 'B'])],
			[
				...passes(1, [
					['A', 30],
					['A', 60]
				]),
				...passes(2, [
					['A', 20],
					['B', 250], // stint start after the flag at 60 s
					['B', 290] // first counted lap after the flag → finish
				])
			],
			rules({ required_laps: 2 })
		);
		expect(only(race, 2)).toMatchObject({
			lap_count: 2,
			finished: true,
			driver_changes: 1,
			total_ms: 290 * S,
			drive_time_ms: (20 + 40) * S
		});
	});

	it('ignores laps, changes and nullified crossings after a team finished', () => {
		const race = buildRelayRace(
			[team(1, ['A', 'B'])],
			passes(1, [
				['A', 30],
				['A', 60], // finish (2 laps)
				['B', 100], // nullified, but after the finish
				['B', 300], // stint start after the finish
				['B', 330]
			]),
			rules({ required_laps: 2 })
		);
		expect(only(race)).toMatchObject({
			lap_count: 2,
			driver_changes: 0,
			nullified_count: 0,
			current_driver_id: 100
		});
		expect(driver(only(race), 'B')).toMatchObject({ stints: 0, nullified_count: 0 });
	});
});
