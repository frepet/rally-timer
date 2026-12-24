import { describe, expect, it } from 'vitest';

import type { HeatEntry, HeatResult, OverallResult } from './heat';
import {
	buildHeatLeaderboard,
	computeHeatResult,
	getHeatResults,
	newFinishers
} from './heatResults';

describe('computeHeatResult', () => {
	const entry: HeatEntry = {
		driver_id: 1,
		driver_name: 'Anna',
		class_id: 1,
		class_name: 'Group A',
		tag: 'A1',
		ts_ms: 1000,
		dnf: false,
		passes: [1500, 3000, 4500],
		manual_position: null
	};

	it('computes laps and marks finished when required laps reached', () => {
		const r = computeHeatResult(entry, 1, 3, 500);
		expect(r.lap_count).toBe(3);
		expect(r.laps).toEqual([500, 1500, 1500]);
		expect(r.total_ms).toBe(3500);
		// First lap (500ms) is the out lap and is excluded from best_lap_ms
		expect(r.best_lap_ms).toBe(1500);
		expect(r.finished).toBe(true);
		expect(r.dnf).toBe(false);
		expect(r.heat_number).toBe(1);
	});

	it('not finished when fewer laps than required', () => {
		const r = computeHeatResult({ ...entry, passes: [1500, 3000] }, 1, 3, 500);
		expect(r.finished).toBe(false);
		expect(r.total_ms).toBeNull();
	});

	it('is a DNF when the heat was closed before the driver finished', () => {
		const r = computeHeatResult({ ...entry, dnf: true, passes: [1500] }, 1, 3, 500);
		expect(r.dnf).toBe(true);
		expect(r.finished).toBe(false);
		expect(r.lap_count).toBe(1);
	});
});

describe('computeHeatResult — best_lap_ms excludes out lap', () => {
	const base: HeatEntry = {
		driver_id: 1,
		driver_name: 'Anna',
		class_id: 1,
		class_name: 'Group A',
		tag: 'A1',
		ts_ms: 1000,
		dnf: false,
		passes: [],
		manual_position: null
	};

	it('returns null when no laps completed', () => {
		const r = computeHeatResult(base, 1, 3, 500);
		expect(r.best_lap_ms).toBeNull();
	});

	it('returns null when only the out lap completed (1 lap total)', () => {
		// passes=[2000] → laps=[1000]; only the out lap, no timed laps
		const r = computeHeatResult({ ...base, passes: [2000] }, 1, 3, 500);
		expect(r.lap_count).toBe(1);
		expect(r.best_lap_ms).toBeNull();
	});

	it('excludes out lap and picks minimum of remaining laps', () => {
		// ts_ms=1000, passes=[1500,3000,4500] → laps=[500,1500,1500]
		// out lap=500ms, best of laps[1+]=min(1500,1500)=1500
		const r = computeHeatResult({ ...base, passes: [1500, 3000, 4500] }, 1, 3, 500);
		expect(r.best_lap_ms).toBe(1500);
	});

	it('picks the fastest non-out lap when laps differ', () => {
		// ts_ms=1000, passes=[2000,3200,4600] → laps=[1000,1200,1400]
		// out lap=1000ms, best of laps[1+]=min(1200,1400)=1200
		const r = computeHeatResult({ ...base, passes: [2000, 3200, 4600] }, 1, 3, 500);
		expect(r.best_lap_ms).toBe(1200);
	});
});

describe('computeHeatResult with manual_position', () => {
	const entry: HeatEntry = {
		driver_id: 1,
		driver_name: 'Anna',
		class_id: 1,
		class_name: 'Group A',
		tag: 'A1',
		ts_ms: 1000,
		dnf: false,
		passes: [1500, 3000, 4500],
		manual_position: null
	};

	it('when manual_position is set, marks finished with no timing data', () => {
		const r = computeHeatResult({ ...entry, manual_position: 1, passes: [] }, 1, 3, 500);
		expect(r.finished).toBe(true);
		expect(r.total_ms).toBeNull();
		expect(r.laps).toEqual([]);
		expect(r.lap_count).toBe(0);
		expect(r.best_lap_ms).toBeNull();
		expect(r.dnf).toBe(false);
		expect(r.manual_position).toBe(1);
	});

	it('ignores passes when manual_position is set', () => {
		const r = computeHeatResult({ ...entry, manual_position: 2 }, 1, 3, 500);
		expect(r.finished).toBe(true);
		expect(r.total_ms).toBeNull();
		expect(r.lap_count).toBe(0);
		expect(r.manual_position).toBe(2);
	});

	it('null manual_position falls through to normal timed result', () => {
		const r = computeHeatResult(entry, 1, 3, 500);
		expect(r.manual_position).toBeNull();
		expect(r.finished).toBe(true);
		expect(r.total_ms).toBe(3500);
	});
});

describe('computeHeatResult lap cap', () => {
	it('stops counting laps once the required laps are done', () => {
		const r = computeHeatResult(
			{
				driver_id: 1,
				driver_name: 'A',
				class_id: 1,
				class_name: 'A',
				tag: 'A',
				ts_ms: 0,
				dnf: false,
				passes: [1000, 2000, 3000, 4000, 5000],
				manual_position: null
			},
			1,
			3,
			500
		);
		expect(r.lap_count).toBe(3);
		expect(r.laps).toEqual([1000, 1000, 1000]);
		expect(r.total_ms).toBe(3000);
		expect(r.finished).toBe(true);
	});
});

describe('buildHeatLeaderboard', () => {
	const mkEntry = (
		name: string,
		passes: number[],
		dnf = false,
		manual_position: number | null = null
	): HeatEntry => ({
		driver_id: name.charCodeAt(0),
		driver_name: name,
		class_id: 1,
		class_name: 'A',
		tag: name,
		ts_ms: 0,
		dnf,
		passes,
		manual_position
	});

	it('finishers by total_ms, then DNF/unfinished by laps desc, then last-lap time', () => {
		const entries = [
			mkEntry('Unfinished', [60000]), // 1 of 3 laps
			mkEntry('DNF', [], true), // dnf, 0 laps
			mkEntry('Slow', [70000, 140000, 210000]), // 3 laps, 210 000 ms total
			mkEntry('Fast', [50000, 100000, 150000]), // 3 laps, 150 000 ms total
			mkEntry('TwoLaps', [40000, 90000], true) // dnf after 2 of 3 laps
		];
		const board = buildHeatLeaderboard(entries, 1, 3, 500);
		expect(board.map((r) => r.driver_name)).toEqual([
			'Fast',
			'Slow',
			'TwoLaps',
			'Unfinished',
			'DNF'
		]);
	});

	it('DNF drivers with equal laps are ranked by time of the last lap', () => {
		const entries = [
			mkEntry('Late', [50000, 110000], true),
			mkEntry('Early', [40000, 90000], true)
		];
		const board = buildHeatLeaderboard(entries, 1, 3, 500);
		expect(board.map((r) => r.driver_name)).toEqual(['Early', 'Late']);
	});

	it('heat_number is forwarded to each result', () => {
		const entries = [mkEntry('Anna', [50000, 100000, 150000])];
		const board = buildHeatLeaderboard(entries, 7, 3, 500);
		expect(board[0].heat_number).toBe(7);
	});
});

describe('buildHeatLeaderboard — heat ends for everyone once the leader finishes', () => {
	const mkEntry = (name: string, passes: number[], dnf = false): HeatEntry => ({
		driver_id: name.charCodeAt(0),
		driver_name: name,
		class_id: 1,
		class_name: 'A',
		tag: name,
		ts_ms: 0,
		dnf,
		passes,
		manual_position: null
	});

	it('a lapped driver finishes at the first crossing after the leader finishes', () => {
		const board = buildHeatLeaderboard(
			[
				mkEntry('Leader', [10000, 20000, 30000]), // finishes 3/3 at 30 000
				mkEntry('Lapped', [15000, 32000, 50000]) // crosses at 32 000 on lap 2
			],
			1,
			3,
			500
		);
		const lapped = board.find((r) => r.driver_name === 'Lapped')!;
		expect(lapped.finished).toBe(true);
		expect(lapped.lap_count).toBe(2);
		expect(lapped.laps).toEqual([15000, 17000]);
		expect(lapped.total_ms).toBe(32000);
		expect(lapped.laps_down).toBe(1);
		expect(board[0].driver_name).toBe('Leader');
		expect(board[0].laps_down).toBe(0);
	});

	it('finishers rank by laps completed, then by time when on the same lap', () => {
		const board = buildHeatLeaderboard(
			[
				mkEntry('TwoDownLate', [31000]), // 1 lap, crosses at 31 000
				mkEntry('Leader', [10000, 20000, 30000]), // flag at 30 000
				mkEntry('TwoDownEarly', [30500]), // 1 lap, crosses at 30 500
				mkEntry('OneDown', [15000, 34000]), // 2 laps, later than the 1-lap finishers
				mkEntry('Unfinished', [9000]) // never crosses after the flag
			],
			1,
			3,
			500
		);
		expect(board.map((r) => r.driver_name)).toEqual([
			'Leader',
			'OneDown',
			'TwoDownEarly',
			'TwoDownLate',
			'Unfinished'
		]);
	});
});

describe('buildHeatLeaderboard — finishes uploaded after the heat was closed', () => {
	const entry = (driver_id: number, passes: number[], dnf = false): HeatEntry => ({
		driver_id,
		driver_name: `D${driver_id}`,
		class_id: 1,
		class_name: 'A',
		tag: `T${driver_id}`,
		ts_ms: 0,
		dnf,
		passes,
		manual_position: null
	});
	const order = (entries: HeatEntry[]): [number, boolean][] =>
		buildHeatLeaderboard(entries, 1, 2, 0).map((r) => [r.driver_id, r.dnf]);

	it('a late finish replaces the DNF', () => {
		const others = [entry(1, [10, 20]), entry(3, [15, 40])];
		expect(order([...others, entry(2, [12], true)])).toEqual([
			[1, false],
			[3, false],
			[2, true]
		]);
		expect(order([...others, entry(2, [12, 30], true)])).toEqual([
			[1, false],
			[2, false],
			[3, false]
		]);
	});

	it('the flag falls for a winner whose passes came late', () => {
		const results = buildHeatLeaderboard(
			[entry(1, [10, 30]), entry(2, [8, 16], true), entry(3, [20], true)],
			1,
			2,
			0
		);
		expect(results.map((r) => [r.driver_id, r.finished, r.laps_down])).toEqual([
			[2, true, 0],
			[1, true, 0],
			[3, true, 1]
		]);
	});
});

describe('buildHeatLeaderboard with manual positions', () => {
	const mkManualEntry = (name: string, pos: number): HeatEntry => ({
		driver_id: name.charCodeAt(0),
		driver_name: name,
		class_id: 1,
		class_name: 'A',
		tag: name,
		ts_ms: 0,
		dnf: false,
		passes: [],
		manual_position: pos
	});

	it('sorts by manual_position ascending', () => {
		const entries = [
			mkManualEntry('Third', 3),
			mkManualEntry('First', 1),
			mkManualEntry('Second', 2)
		];
		const board = buildHeatLeaderboard(entries, 1, 3, 500);
		expect(board.map((r) => r.driver_name)).toEqual(['First', 'Second', 'Third']);
		expect(board.every((r) => r.finished)).toBe(true);
		expect(board.every((r) => r.total_ms === null)).toBe(true);
	});

	it('manual finishers rank above DNF', () => {
		const entries = [
			{
				driver_id: 1,
				driver_name: 'DNF',
				class_id: 1,
				class_name: 'A',
				tag: 'DNF',
				ts_ms: 0,
				dnf: true,
				passes: [],
				manual_position: null
			},
			mkManualEntry('Second', 2),
			mkManualEntry('First', 1)
		];
		const board = buildHeatLeaderboard(entries, 1, 3, 500);
		expect(board.map((r) => r.driver_name)).toEqual(['First', 'Second', 'DNF']);
	});

	it('manual finishers have manual_position in result', () => {
		const board = buildHeatLeaderboard([mkManualEntry('Alice', 1)], 1, 3, 500);
		expect(board[0].manual_position).toBe(1);
	});
});

describe('getHeatResults', () => {
	const mkOverall = (
		driver_id: number,
		driver_name: string,
		heatResults: HeatResult[]
	): OverallResult => ({
		driver_id,
		driver_name,
		class_id: 1,
		class_name: 'A',
		driver_uuid: `uuid-${driver_id}`,
		total_points: 0,
		best_position: 1,
		best_total_ms: null,
		best_total_laps: null,
		best_total_full_distance: false,
		best_lap_ms: null,
		median_lap_ms: null,
		heat_results: heatResults
	});

	const mkHR = (
		driver_id: number,
		driver_name: string,
		heat_number: number,
		total_ms: number | null,
		finished: boolean
	): HeatResult => ({
		driver_id,
		driver_name,
		class_id: 1,
		class_name: 'A',
		tag: driver_name,
		heat_number,
		laps: [],
		lap_count: finished ? 3 : 1,
		total_ms,
		best_lap_ms: null,
		finished,
		laps_down: finished ? 0 : null,
		dnf: false,
		manual_position: null
	});

	it('returns empty array when leaderboard is empty', () => {
		expect(getHeatResults([], 1)).toEqual([]);
	});

	it('returns only results for the given heat number', () => {
		const overall = mkOverall(1, 'Alice', [
			mkHR(1, 'Alice', 1, 100000, true),
			mkHR(1, 'Alice', 2, 90000, true)
		]);
		const result = getHeatResults([overall], 1);
		expect(result).toHaveLength(1);
		expect(result[0].heat_number).toBe(1);
	});

	it('collects results from all drivers for that heat', () => {
		const d1 = mkOverall(1, 'Alice', [mkHR(1, 'Alice', 1, 100000, true)]);
		const d2 = mkOverall(2, 'Bob', [mkHR(2, 'Bob', 1, 110000, true)]);
		const result = getHeatResults([d1, d2], 1);
		expect(result).toHaveLength(2);
	});

	it('sorts results using heatResultComparator (faster finisher first)', () => {
		const d1 = mkOverall(1, 'Slow', [mkHR(1, 'Slow', 1, 120000, true)]);
		const d2 = mkOverall(2, 'Fast', [mkHR(2, 'Fast', 1, 100000, true)]);
		const result = getHeatResults([d1, d2], 1);
		expect(result[0].driver_name).toBe('Fast');
	});

	it('returns empty array when no results match the heat number', () => {
		const overall = mkOverall(1, 'Alice', [mkHR(1, 'Alice', 2, 100000, true)]);
		expect(getHeatResults([overall], 1)).toEqual([]);
	});
});

describe('newFinishers', () => {
	const entry = (driver_id: number, driver_name: string, passes: number[]) => ({
		driver_id,
		driver_name,
		class_id: 1,
		class_name: 'A',
		tag: `TAG${driver_id}`,
		ts_ms: 0,
		dnf: false,
		passes,
		manual_position: null
	});
	const results = buildHeatLeaderboard(
		[
			entry(1, 'Anna', [10_000, 20_000]),
			entry(2, 'Bertil', [11_000, 21_000]),
			entry(3, 'Cecilia', [12_000])
		],
		1,
		2,
		0
	);

	it('returns finishers not yet announced, with their finishing position', () => {
		expect(newFinishers(results, [1])).toEqual([
			{ driver_id: 2, driver_name: 'Bertil', position: 2 }
		]);
	});

	it('ignores drivers still on track', () => {
		expect(newFinishers(results, [1, 2])).toEqual([]);
	});
});
