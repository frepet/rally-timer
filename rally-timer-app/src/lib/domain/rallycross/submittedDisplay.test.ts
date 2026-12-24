import { describe, expect, it } from 'vitest';

import type { HeatEntry } from './heat';
import { buildHeatLeaderboard } from './heatResults';
import { buildRxDisplay } from './liveDisplay';
import { buildOverallLeaderboard } from './overallLeaderboard';
import { buildRallycrossSubmission } from './submission';
import { buildRxDisplayFromSubmission } from './submittedDisplay';

describe('submitting an event', () => {
	const REQUIRED_LAPS = 3;
	const COOLDOWN_MS = 5000;
	const NAMES = ['Anna', 'Bo', 'Cid', 'Di'];

	const entry = (driverId: number, outcome: Partial<HeatEntry>): HeatEntry => ({
		driver_id: driverId,
		driver_name: NAMES[driverId],
		class_id: 1,
		class_name: 'A',
		tag: `T${driverId}`,
		ts_ms: 0,
		passes: [],
		dnf: false,
		manual_position: null,
		...outcome
	});
	const heat = (number: number, entries: HeatEntry[]) =>
		buildHeatLeaderboard(entries, number, REQUIRED_LAPS, COOLDOWN_MS).map((result) => ({
			...result,
			driver_uuid: `uuid-${result.driver_id}`
		}));

	it('changes nothing on the result page: lapped, broken down, never started and judged', () => {
		const heats = [
			...heat(1, [
				entry(0, { passes: [20_000, 40_000, 60_000] }),
				entry(1, { passes: [25_000, 61_000] }),
				entry(2, { passes: [22_000, 45_000], dnf: true }),
				entry(3, { dnf: true })
			]),
			...heat(2, [
				entry(3, { manual_position: 1 }),
				entry(1, { manual_position: 2 }),
				entry(2, { dnf: true })
			])
		];
		const live = buildRxDisplay(
			buildOverallLeaderboard(heats).map((r) => ({ ...r, driver_uuid: `uuid-${r.driver_id}` }))
		);
		expect(buildRxDisplayFromSubmission(buildRallycrossSubmission(heats))).toEqual(live);
		expect(live.standings.map((s) => [s.driver_name, s.finished])).toEqual([
			['Bo', true],
			['Anna', true],
			['Di', true],
			['Cid', false]
		]);
	});
});

describe('buildRxDisplayFromSubmission', () => {
	const row = (
		stage: number,
		driver: string,
		elapsed: number | null,
		dnf = false,
		bestLap: number | null = null
	) => ({
		stage_name: `Rallycross heat ${stage}`,
		driver_name: driver,
		class_name: 'A',
		elapsed_ms: elapsed,
		best_lap_ms: bestLap,
		dnf
	});

	it('orders heat entries by time with DNF drivers last', () => {
		const display = buildRxDisplayFromSubmission([
			row(1, 'Slow', 70000),
			row(1, 'Fast', 60000),
			row(1, 'Broken', null, true)
		]);

		expect(display.heats).toHaveLength(1);
		expect(display.heats[0].entries.map((e) => e.driver_name)).toEqual(['Fast', 'Slow', 'Broken']);
		expect(display.heats[0].entries[2].dnf).toBe(true);
	});

	it('orders two DNF drivers deterministically by name', () => {
		const display = buildRxDisplayFromSubmission([
			row(1, 'Zed', null, true),
			row(1, 'Anna', null, true)
		]);
		expect(display.heats[0].entries.map((e) => e.driver_name)).toEqual(['Anna', 'Zed']);
	});

	it('awards points per heat and accumulates standings, DNF gives zero', () => {
		const display = buildRxDisplayFromSubmission([
			// Heat 1: Fast wins (2p), Slow second (1p)
			row(1, 'Fast', 60000),
			row(1, 'Slow', 70000),
			// Heat 2: Slow wins (2p), Fast DNFs (0p)
			row(2, 'Slow', 69000),
			row(2, 'Fast', null, true)
		]);

		const byName = new Map(display.standings.map((s) => [s.driver_name, s]));
		expect(byName.get('Slow')?.total_points).toBe(3);
		expect(byName.get('Fast')?.total_points).toBe(2);
		// Standings sorted by points desc
		expect(display.standings[0].driver_name).toBe('Slow');
	});

	it('tracks best total and best lap across heats', () => {
		const display = buildRxDisplayFromSubmission([
			row(1, 'Fast', 65000, false, 21000),
			row(2, 'Fast', 60000, false, 22000)
		]);
		expect(display.standings[0].best_total_ms).toBe(60000);
		expect(display.standings[0].best_lap_ms).toBe(21000);
	});

	it('marks drivers with at least one finished heat as finished in the standings', () => {
		const display = buildRxDisplayFromSubmission([
			row(1, 'Fast', 60000),
			row(1, 'Broken', null, true)
		]);
		const byName = new Map(display.standings.map((s) => [s.driver_name, s.finished]));
		expect(byName).toEqual(
			new Map([
				['Fast', true],
				['Broken', false]
			])
		);
	});

	it('picks the best total by laps, then time, and keeps its lap count', () => {
		const display = buildRxDisplayFromSubmission([
			{ ...row(1, 'Kent', 470000), lap_times_ms: Array(27).fill(17000) },
			{ ...row(2, 'Kent', 490000), lap_times_ms: Array(28).fill(17000) }
		]);
		expect(display.standings[0]).toMatchObject({ best_total_ms: 490000, best_total_laps: 28 });
	});

	it('fills heat entries with lap count, laps down and median lap from stored lap times', () => {
		const display = buildRxDisplayFromSubmission([
			{ ...row(1, 'Fredrik', 60000), lap_times_ms: [15000, 15000, 15000, 15000] },
			{ ...row(1, 'Kent', 62000), lap_times_ms: [20000, 10000, 14000] },
			{ ...row(1, 'Old', 63000) }
		]);
		expect(
			display.heats[0].entries.map((e) => [e.lap_count, e.laps_down, e.median_lap_ms])
		).toEqual([
			[4, 0, 15000],
			[3, 1, 12000],
			[null, null, null]
		]);
	});

	it('gives heat entries the same diff as the live view when lap times are stored', () => {
		const display = buildRxDisplayFromSubmission([
			{ ...row(1, 'Fredrik', 60000), heat_position: 1, lap_times_ms: [15000, 15000, 15000, 15000] },
			{ ...row(1, 'Tomas', 45000), heat_position: 2, lap_times_ms: [15000, 15000, 15000] },
			{ ...row(1, 'Kent', 46500), heat_position: 3, lap_times_ms: [15000, 16500, 15000] },
			{ ...row(1, 'Broken', null, true), heat_position: 4, lap_times_ms: [15000, 15000] }
		]);
		expect(display.heats[0].entries.map((e) => [e.driver_name, e.laps_down, e.delta_ms])).toEqual([
			['Fredrik', 0, 0],
			['Tomas', 1, 0],
			['Kent', 1, 1500],
			['Broken', null, 0]
		]);
	});

	it('shows how far a DNF came, as the live view does', () => {
		const [heat] = buildRxDisplayFromSubmission([
			{ ...row(1, 'Broken', null, true), lap_times_ms: [15000, 16000] },
			{ ...row(1, 'Parked', null, true), lap_times_ms: [] },
			{ ...row(1, 'Unknown', null, true) }
		]).heats;
		expect(heat.entries.map((e) => [e.driver_name, e.total_ms, e.lap_count])).toEqual([
			['Broken', 31000, 2],
			['Parked', null, 0],
			['Unknown', null, null]
		]);
	});

	it('leaves the heat diff unknown for results stored without lap times', () => {
		const display = buildRxDisplayFromSubmission([row(1, 'A', 60000), row(1, 'B', 61000)]);
		expect(display.heats[0].entries.map((e) => e.delta_ms)).toEqual([null, null]);
	});

	it('flags a best total from fewer laps than the heat winner as not full distance', () => {
		const display = buildRxDisplayFromSubmission([
			{ ...row(1, 'Fredrik', 60000), lap_times_ms: [15000, 15000, 15000, 15000] },
			{ ...row(1, 'Kent', 62000), lap_times_ms: [20000, 21000, 21000] },
			{ ...row(2, 'Old', 63000) }
		]);
		const full = new Map(display.standings.map((s) => [s.driver_name, s.best_total_full_distance]));
		expect(full).toEqual(
			new Map([
				['Fredrik', true],
				['Kent', false],
				['Old', true]
			])
		);
	});

	it('takes the median lap over every heat, leaving out each out lap', () => {
		const display = buildRxDisplayFromSubmission([
			{ ...row(1, 'Kent', 56000), lap_times_ms: [20000, 10000, 12000, 14000] },
			{ ...row(2, 'Kent', 49000), lap_times_ms: [25000, 11000, 13000] }
		]);
		expect(display.standings[0].median_lap_ms).toBe(12000);
	});

	it('leaves laps and median unknown for results stored without lap times', () => {
		const display = buildRxDisplayFromSubmission([row(1, 'Kent', 490000)]);
		expect(display.standings[0]).toMatchObject({
			best_total_ms: 490000,
			best_total_laps: null,
			median_lap_ms: null
		});
	});

	it('ignores non-rallycross stage rows', () => {
		const display = buildRxDisplayFromSubmission([
			row(1, 'Fast', 60000),
			{
				stage_name: 'SS1',
				driver_name: 'Fast',
				class_name: 'A',
				elapsed_ms: 99999,
				best_lap_ms: null,
				dnf: false
			}
		]);
		expect(display.heats).toHaveLength(1);
		expect(display.standings[0].best_total_ms).toBe(60000);
	});

	it('lists heats newest first', () => {
		const display = buildRxDisplayFromSubmission([row(1, 'A', 1000), row(3, 'A', 1000)]);
		expect(display.heats.map((h) => h.number)).toEqual([3, 1]);
	});
});
