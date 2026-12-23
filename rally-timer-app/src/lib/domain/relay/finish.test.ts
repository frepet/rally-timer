import { describe, expect, it } from 'vitest';

import { buildRelayRace } from './buildRace';
import { lapsUntilFinish, relayFlagMs } from './finish';
import { driver, only, passes, rules, S, START, team } from './testFixtures';

describe('flag and finish', () => {
	it('relayFlagMs is the first team to complete the distance', () => {
		const lap = (end: number) => ({
			driver_id: 1,
			start_ms: 0,
			end_ms: end,
			lap_ms: 0,
			out_lap: false
		});
		expect(relayFlagMs([[lap(10), lap(20)], [lap(5), lap(25)], [lap(1)]], 2)).toBe(20);
		expect(relayFlagMs([[lap(10)]], 2)).toBeNull();
	});

	it('lapsUntilFinish caps the distance and ends at the first lap after the flag', () => {
		const laps = [10, 20, 30, 40].map((end) => ({
			driver_id: 1,
			start_ms: end - 10,
			end_ms: end,
			lap_ms: 10,
			out_lap: false
		}));
		expect(lapsUntilFinish(laps, 3, null)).toMatchObject({ finished: true });
		expect(lapsUntilFinish(laps, 3, null).laps).toHaveLength(3);
		expect(lapsUntilFinish(laps, 10, 25).laps).toHaveLength(3);
		expect(lapsUntilFinish(laps, 10, 25).finished).toBe(true);
		expect(lapsUntilFinish(laps, 10, 45)).toMatchObject({ finished: false });
	});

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
