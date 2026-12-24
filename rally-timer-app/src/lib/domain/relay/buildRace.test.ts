import { describe, expect, it } from 'vitest';

import { buildRelayRace, relayStatus } from './buildRace';
import { driver, only, passes, rules, S, START, team } from './testFixtures';

describe('ranking and status', () => {
	it('ranks by laps, then by crossing time including pit time — not by drive time', () => {
		// Team 1 changes driver and loses time in the pits; team 2 never stops but
		// laps slower. Same laps: team 2 crossed first, so it ranks first even
		// though team 1 has the lower summed drive time.
		const race = buildRelayRace(
			[team(1, ['A', 'B']), team(2, ['A'])],
			[
				...passes(1, [
					['A', 20],
					['B', 200],
					['B', 220]
				]),
				...passes(2, [
					['A', 100],
					['A', 200]
				])
			],
			rules({ required_laps: 10 })
		);
		expect(race.standings.map((s) => s.team_id)).toEqual([2, 1]);
		expect(only(race, 1).drive_time_ms).toBe(40 * S);
		expect(only(race, 2).drive_time_ms).toBe(200 * S);
		expect(only(race, 1).gap_ms).toBe(20 * S);
	});

	it('teams with no laps sort last by name', () => {
		const race = buildRelayRace(
			[team(3, ['A'], 'Zulu'), team(2, ['A'], 'Alpha'), team(1, ['A'], 'Mike')],
			passes(1, [['A', 30]]),
			rules()
		);
		expect(race.standings.map((s) => s.team_name)).toEqual(['Mike', 'Alpha', 'Zulu']);
		expect(only(race, 2)).toMatchObject({
			lap_count: 0,
			elapsed_ms: null,
			gap_laps: 1,
			gap_ms: null,
			current_driver_id: null,
			best_lap_ms: null,
			median_lap_ms: null,
			drive_time_ms: 0
		});
	});

	it('closing the race marks unfinished teams DNF and keeps finishers', () => {
		const race = buildRelayRace(
			[team(1, ['A']), team(2, ['A'])],
			[
				...passes(1, [
					['A', 30],
					['A', 60]
				]),
				...passes(2, [
					['A', 40],
					['A', 100] // after the close
				])
			],
			rules({ required_laps: 2, closed_at: START + 70 * S })
		);
		expect(race.status).toBe('closed');
		expect(only(race, 1)).toMatchObject({ finished: true, dnf: false });
		expect(only(race, 2)).toMatchObject({ finished: false, dnf: true, lap_count: 1 });
	});

	it('a race ended before the flag ranks DNFs by laps then elapsed', () => {
		const race = buildRelayRace(
			[team(1, ['A']), team(2, ['A']), team(3, ['A'])],
			[
				...passes(1, [['A', 50]]),
				...passes(2, [
					['A', 30],
					['A', 60]
				]),
				...passes(3, [['A', 40]])
			],
			rules({ closed_at: START + 70 * S })
		);
		expect(race.standings.map((s) => [s.team_id, s.dnf])).toEqual([
			[2, true],
			[3, true],
			[1, true]
		]);
	});

	it('status follows the race lifecycle', () => {
		expect(relayStatus(null, [])).toBe('not_started');
		expect(relayStatus({ started_at: 1, closed_at: null }, [])).toBe('running');
		expect(relayStatus({ started_at: 1, closed_at: null }, [{ finished: false }])).toBe('running');
		expect(
			relayStatus({ started_at: 1, closed_at: null }, [{ finished: true }, { finished: true }])
		).toBe('finished');
		expect(relayStatus({ started_at: 1, closed_at: 2 }, [{ finished: true }])).toBe('closed');
	});

	it('lists every team with empty statistics before the start', () => {
		const race = buildRelayRace(
			[team(1, ['A', 'B'])],
			passes(1, [
				['A', 30],
				['A', 60]
			]),
			null
		);
		expect(race.status).toBe('not_started');
		expect(only(race)).toMatchObject({ lap_count: 0, finished: false, dnf: false });
		expect(only(race).drivers).toHaveLength(2);
	});
});

describe('statistics', () => {
	it('aggregates per driver and per team', () => {
		const race = buildRelayRace(
			[team(1, ['A', 'B', 'C'])],
			passes(1, [
				['A', 40], // out lap (A)
				['A', 70], // 30
				['A', 102], // 32
				['B', 150], // nullified
				['B', 290], // stint start B
				['B', 318], // 28
				['B', 347], // 29
				['B', 377], // 30
				['A', 400], // nullified
				['A', 600], // stint start A
				['A', 631] // 31
			]),
			rules()
		);
		const s = only(race);
		expect(s).toMatchObject({
			lap_count: 7,
			best_lap_ms: 28 * S,
			median_lap_ms: 30 * S,
			driver_changes: 2,
			drive_time_ms: (40 + 30 + 32 + 28 + 29 + 30 + 31) * S,
			nullified_count: 2,
			elapsed_ms: 631 * S,
			current_driver_id: 100
		});
		expect(driver(s, 'A')).toMatchObject({
			lap_count: 4,
			best_lap_ms: 30 * S,
			median_lap_ms: 31 * S,
			stints: 2,
			drive_time_ms: (40 + 30 + 32 + 31) * S,
			nullified_count: 1
		});
		expect(driver(s, 'B')).toMatchObject({
			lap_count: 3,
			best_lap_ms: 28 * S,
			median_lap_ms: 29 * S,
			stints: 1,
			drive_time_ms: (28 + 29 + 30) * S,
			nullified_count: 1
		});
		expect(driver(s, 'C')).toMatchObject({
			lap_count: 0,
			best_lap_ms: null,
			median_lap_ms: null,
			stints: 0,
			drive_time_ms: 0,
			nullified_count: 0
		});
		expect(s.drivers.map((d) => d.driver_name)).toEqual(['A', 'B', 'C']);
	});

	it('current driver switches at the stint start, before the first counted lap', () => {
		const race = buildRelayRace(
			[team(1, ['A', 'B'])],
			passes(1, [
				['A', 30],
				['B', 250]
			]),
			rules()
		);
		expect(only(race).current_driver_id).toBe(101);
		expect(driver(only(race), 'B')).toMatchObject({ stints: 1, lap_count: 0 });
	});
});
