import { describe, expect, it } from 'vitest';

import {
	buildRallycrossSubmission,
	heatStageName,
	isRallycrossSubmission,
	parseHeatStageName
} from './submission';

describe('buildRallycrossSubmission', () => {
	const mkHeatResult = (
		driver_id: number,
		driver_name: string,
		heat_number: number,
		finished: boolean,
		total_ms: number | null,
		dnf = false
	) => ({
		driver_id,
		driver_name,
		class_id: 1,
		class_name: 'Group A',
		tag: `tag${driver_id}`,
		heat_number,
		laps: [],
		lap_count: 0,
		total_ms,
		best_lap_ms: null,
		finished,
		laps_down: finished ? 0 : null,
		dnf,
		dnf_time_ms: null,
		manual_position: null,
		driver_uuid: `uuid-${driver_name.toLowerCase()}`
	});

	it('emits one row per driver per heat with actual elapsed_ms', () => {
		// Results pre-sorted by heatResultComparator (as buildHeatLeaderboard returns)
		const results = [
			mkHeatResult(1, 'Alice', 1, true, 30000), // 1st in heat 1
			mkHeatResult(2, 'Bob', 1, true, 32000), // 2nd in heat 1
			mkHeatResult(2, 'Bob', 2, true, 29000), // 1st in heat 2
			mkHeatResult(1, 'Alice', 2, true, 31000) // 2nd in heat 2
		];
		const rows = buildRallycrossSubmission(results);
		expect(rows).toHaveLength(4);
		expect(rows[0]).toMatchObject({
			stage_name: 'Rallycross heat 1',
			driver_name: 'Alice',
			elapsed_ms: 30000,
			dnf: false
		});
		expect(rows[1]).toMatchObject({
			stage_name: 'Rallycross heat 1',
			driver_name: 'Bob',
			elapsed_ms: 32000,
			dnf: false
		});
		expect(rows[2]).toMatchObject({
			stage_name: 'Rallycross heat 2',
			driver_name: 'Bob',
			elapsed_ms: 29000,
			dnf: false
		});
		expect(rows[3]).toMatchObject({
			stage_name: 'Rallycross heat 2',
			driver_name: 'Alice',
			elapsed_ms: 31000,
			dnf: false
		});
	});

	it('stores the lap times driven in the heat', () => {
		const result = { ...mkHeatResult(1, 'Alice', 1, true, 45000), laps: [20000, 12000, 13000] };
		expect(buildRallycrossSubmission([result])[0].lap_times_ms).toEqual([20000, 12000, 13000]);
	});

	it('DNF entries get elapsed_ms null and dnf true', () => {
		const rows = buildRallycrossSubmission([
			mkHeatResult(1, 'Alice', 1, true, 30000),
			mkHeatResult(2, 'Bob', 1, false, null, true)
		]);
		expect(rows[0]).toMatchObject({ elapsed_ms: 30000, dnf: false });
		expect(rows[1]).toMatchObject({ elapsed_ms: null, dnf: true });
	});

	it('unfinished non-DNF drivers get elapsed_ms null', () => {
		// Driver completed fewer laps but is not explicitly DNF — no time stored
		const rows = buildRallycrossSubmission([
			mkHeatResult(1, 'Alice', 1, true, 30000),
			mkHeatResult(2, 'Bob', 1, false, null, false)
		]);
		expect(rows[0]).toMatchObject({ elapsed_ms: 30000, dnf: false });
		expect(rows[1]).toMatchObject({ elapsed_ms: null, dnf: false });
	});

	it('sets elapsed_ms null for finished entries with no time (manual position)', () => {
		const result = { ...mkHeatResult(1, 'Alice', 1, true, null), manual_position: 1 };
		const rows = buildRallycrossSubmission([result]);
		expect(rows[0]).toMatchObject({ dnf: false, elapsed_ms: null });
	});
});

describe('isRallycrossSubmission', () => {
	it('is false for empty results', () => {
		expect(isRallycrossSubmission([])).toBe(false);
	});

	it('is true when any stage matches the heat pattern', () => {
		expect(
			isRallycrossSubmission([{ stage_name: 'SS1' }, { stage_name: 'Rallycross heat 3' }])
		).toBe(true);
	});

	it('is false for plain rally stages', () => {
		expect(isRallycrossSubmission([{ stage_name: 'SS1' }, { stage_name: 'SS2' }])).toBe(false);
	});
});

describe('heat stage names', () => {
	it('round-trips the heat number', () => {
		expect(parseHeatStageName(heatStageName(12))).toBe(12);
	});

	it('does not mistake rally stages for heats', () => {
		expect(parseHeatStageName('SS1')).toBeNull();
		expect(parseHeatStageName('Rallycross heat final')).toBeNull();
	});
});
