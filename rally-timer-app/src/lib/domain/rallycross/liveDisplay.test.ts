import { describe, expect, it } from 'vitest';

import type { HeatResult, OverallResult } from './heat';
import { buildRxDisplay } from './liveDisplay';

function heatResult(partial: Partial<HeatResult> & { driver_name: string }): HeatResult {
	return {
		driver_id: 1,
		class_id: 1,
		class_name: 'A',
		tag: 'TAG',
		heat_number: 1,
		laps: [],
		lap_count: 0,
		total_ms: null,
		best_lap_ms: null,
		finished: false,
		laps_down: null,
		dnf: false,
		dnf_time_ms: null,
		manual_position: null,
		...partial
	};
}

function overall(partial: Partial<OverallResult> & { driver_name: string }): OverallResult {
	return {
		driver_id: 1,
		class_id: 1,
		class_name: 'A',
		driver_uuid: `uuid-${partial.driver_name}`,
		total_points: 0,
		best_position: 1,
		best_total_ms: null,
		best_total_laps: null,
		best_total_full_distance: false,
		best_lap_ms: null,
		median_lap_ms: null,
		best_heat_number: null,
		heat_results: [],
		...partial
	};
}

describe('buildRxDisplay', () => {
	it('ranks DNF drivers by laps with delta 0 across lap counts and a delta within equal laps', () => {
		const mk = (name: string, laps: number[], finished: boolean, dnf: boolean) =>
			heatResult({
				driver_name: name,
				laps,
				lap_count: laps.length,
				finished,
				dnf,
				total_ms: finished ? laps.reduce((a, b) => a + b, 0) : null
			});
		const results = [
			mk('Fin', [50000, 50000, 50000], true, false),
			mk('TwoA', [50000, 52000], false, true),
			mk('TwoB', [50000, 55000], false, true),
			mk('One', [60000], false, true)
		];
		const lb = results.map((r) => overall({ driver_name: r.driver_name, heat_results: [r] }));
		const entries = buildRxDisplay(lb).heats[0].entries;
		expect(entries.map((e) => e.driver_name)).toEqual(['Fin', 'TwoA', 'TwoB', 'One']);
		expect(entries.map((e) => e.total_ms)).toEqual([150000, 102000, 105000, 60000]);
		expect(entries.map((e) => e.delta_ms)).toEqual([0, 0, 3000, 0]);
	});

	it('shows laps down for lapped finishers and only compares times on the same lap', () => {
		const fin = (name: string, lap_count: number, total_ms: number) =>
			heatResult({
				driver_name: name,
				lap_count,
				total_ms,
				finished: true,
				laps_down: 30 - lap_count
			});
		const results = [
			fin('Kent', 27, 490000),
			fin('Fredrik', 30, 486900),
			fin('Tomas', 27, 488400),
			fin('Johan', 29, 500400)
		];
		const lb = results.map((r) => overall({ driver_name: r.driver_name, heat_results: [r] }));
		const entries = buildRxDisplay(lb).heats[0].entries;
		expect(entries.map((e) => e.driver_name)).toEqual(['Fredrik', 'Johan', 'Tomas', 'Kent']);
		expect(entries.map((e) => e.laps_down)).toEqual([0, 1, 3, 3]);
		expect(entries.map((e) => e.delta_ms)).toEqual([0, 0, 0, 1600]);
	});

	it('marks lapped finishers as finished in the standings, unlike drivers who never finished', () => {
		const lb = [
			overall({
				driver_name: 'Leader',
				best_total_ms: 486900,
				heat_results: [heatResult({ driver_name: 'Leader', finished: true, laps_down: 0 })]
			}),
			overall({
				driver_name: 'Lapped',
				heat_results: [heatResult({ driver_name: 'Lapped', finished: true, laps_down: 3 })]
			}),
			overall({
				driver_name: 'Broken',
				heat_results: [heatResult({ driver_name: 'Broken', dnf: true })]
			})
		];
		expect(buildRxDisplay(lb).standings.map((s) => s.finished)).toEqual([true, true, false]);
	});

	it('passes the best total lap count and median lap through to the standings', () => {
		const lb = [
			overall({
				driver_name: 'Kent',
				best_total_ms: 490000,
				best_total_laps: 27,
				median_lap_ms: 17160
			})
		];
		expect(buildRxDisplay(lb).standings[0]).toMatchObject({
			best_total_ms: 490000,
			best_total_laps: 27,
			median_lap_ms: 17160
		});
	});

	it('gives each heat entry its median lap, leaving out the out lap', () => {
		const r = heatResult({ driver_name: 'Kent', laps: [20000, 10000, 14000, 12000] });
		const lb = [overall({ driver_name: 'Kent', heat_results: [r] })];
		expect(buildRxDisplay(lb).heats[0].entries[0].median_lap_ms).toBe(12000);
	});

	it('gives each best total its laps down and the gap to the fastest on the same lap count', () => {
		const best = (name: string, ms: number, laps: number) =>
			overall({ driver_name: name, best_total_ms: ms, best_total_laps: laps });
		const lb = [
			best('Johan', 500400, 29),
			best('Fredrik', 486900, 30),
			best('Kent', 490000, 27),
			best('Tomas', 488400, 27),
			overall({ driver_name: 'Broken' })
		];
		const gaps = buildRxDisplay(lb).standings.map((s) => [
			s.driver_name,
			s.best_total_laps_down,
			s.best_total_delta_ms
		]);
		expect(gaps).toEqual([
			['Johan', 1, 0],
			['Fredrik', 0, 0],
			['Kent', 3, 1600],
			['Tomas', 3, 0],
			['Broken', null, null]
		]);
	});

	it('returns empty display for empty leaderboard', () => {
		expect(buildRxDisplay([])).toEqual({ standings: [], heats: [] });
	});

	it('maps standings and groups heat results by heat number, newest first', () => {
		const leaderboard: OverallResult[] = [
			overall({
				driver_name: 'Alice',
				total_points: 7,
				best_total_ms: 60000,
				heat_results: [
					heatResult({ driver_name: 'Alice', heat_number: 1, total_ms: 61000, finished: true }),
					heatResult({ driver_name: 'Alice', heat_number: 2, total_ms: 60000, finished: true })
				]
			}),
			overall({
				driver_name: 'Bob',
				total_points: 5,
				best_total_ms: 62000,
				heat_results: [
					heatResult({ driver_name: 'Bob', heat_number: 1, total_ms: 62000, finished: true })
				]
			})
		];

		const display = buildRxDisplay(leaderboard);
		expect(display.standings.map((s) => s.driver_name)).toEqual(['Alice', 'Bob']);
		expect(display.heats.map((h) => h.number)).toEqual([2, 1]);
		expect(display.heats[1].entries.map((e) => e.driver_name)).toEqual(['Alice', 'Bob']);
		expect(display.heats[1].entries.map((e) => e.position)).toEqual([1, 2]);
	});
});
