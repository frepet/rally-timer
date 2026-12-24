import { describe, expect, it } from 'vitest';

import { buildLiveStages } from './liveStages';
import { buildRallyRows } from './rallyRows';

// Minimal fixture helpers
const driver = (id: number, name: string, class_name: string, rfid_tag = `tag${id}`) => ({
	id,
	uuid: `uuid-${id}`,
	name,
	class_name,
	rfid_tag
});

const stage = (id: number, name = `SS${id}`) => ({ id, name, is_closed: false });
const start = (driver_id: number, stage_id: number, ts: number) => ({ driver_id, stage_id, ts });
const finish = (stage_id: number, tag: string, ts: number, dnf = false, penalty_ms = 0) => ({
	stage_id,
	tag,
	ts,
	dnf,
	penalty_ms,
	synthetic: false
});

describe('buildRallyRows', () => {
	it('returns empty array for empty stage data', () => {
		expect(buildRallyRows([])).toEqual([]);
	});

	it('returns one row per driver with finished_stages count', () => {
		const stageData = [
			{
				name: 'SS1',
				status: 'closed' as const,
				rows: [
					{
						driver_uuid: 'uuid-alice',
						driver_name: 'Alice',
						class_name: 'A',
						stage_ms: 4000,
						penalty_ms: 0,
						position: 1,
						delta_p1: 0,
						delta_prev: null,
						dnf: false,
						synthetic: false
					}
				]
			}
		];
		const rows = buildRallyRows(stageData);
		expect(rows).toHaveLength(1);
		expect(rows[0].driver_name).toBe('Alice');
		expect(rows[0].total_ms).toBe(4000);
		expect(rows[0].finished_stages).toBe(1);
	});

	it('sums stage times across multiple stages for the same driver', () => {
		const stageData = [
			{
				name: 'SS1',
				status: 'closed' as const,
				rows: [
					{
						driver_uuid: 'uuid-alice',
						driver_name: 'Alice',
						class_name: 'A',
						stage_ms: 4000,
						penalty_ms: 0,
						position: 1,
						delta_p1: 0,
						delta_prev: null,
						dnf: false,
						synthetic: false
					}
				]
			},
			{
				name: 'SS2',
				status: 'closed' as const,
				rows: [
					{
						driver_uuid: 'uuid-alice',
						driver_name: 'Alice',
						class_name: 'A',
						stage_ms: 7000,
						penalty_ms: 0,
						position: 1,
						delta_p1: 0,
						delta_prev: null,
						dnf: false,
						synthetic: false
					}
				]
			}
		];
		const rows = buildRallyRows(stageData);
		expect(rows).toHaveLength(1);
		expect(rows[0].total_ms).toBe(11000);
		expect(rows[0].finished_stages).toBe(2);
	});

	it('assigns positions sorted by total_ms', () => {
		const stageData = [
			{
				name: 'SS1',
				status: 'closed' as const,
				rows: [
					{
						driver_uuid: 'uuid-alice',
						driver_name: 'Alice',
						class_name: 'A',
						stage_ms: 4000,
						penalty_ms: 0,
						position: 1,
						delta_p1: 0,
						delta_prev: null,
						dnf: false,
						synthetic: false
					},
					{
						driver_uuid: 'uuid-bob',
						driver_name: 'Bob',
						class_name: 'A',
						stage_ms: 5000,
						penalty_ms: 0,
						position: 2,
						delta_p1: 1000,
						delta_prev: 1000,
						dnf: false,
						synthetic: false
					}
				]
			}
		];
		const rows = buildRallyRows(stageData);
		expect(rows[0].driver_name).toBe('Alice');
		expect(rows[0].position).toBe(1);
		expect(rows[1].driver_name).toBe('Bob');
		expect(rows[1].position).toBe(2);
	});

	it('driver with more stages ranks above driver with fewer stages even if total time is slower', () => {
		// Alice: SS1=10000, SS2=10000 → total=20000, 2 stages
		// Bob: SS1=5000 → total=5000, 1 stage
		// Alice should rank P1 despite slower time because she has more stages
		const stageData = [
			{
				name: 'SS1',
				status: 'closed' as const,
				rows: [
					{
						driver_uuid: 'uuid-alice',
						driver_name: 'Alice',
						class_name: 'A',
						stage_ms: 10000,
						penalty_ms: 0,
						position: 1,
						delta_p1: 0,
						delta_prev: null,
						dnf: false,
						synthetic: false
					},
					{
						driver_uuid: 'uuid-bob',
						driver_name: 'Bob',
						class_name: 'A',
						stage_ms: 5000,
						penalty_ms: 0,
						position: 1,
						delta_p1: 0,
						delta_prev: null,
						dnf: false,
						synthetic: false
					}
				]
			},
			{
				name: 'SS2',
				status: 'closed' as const,
				rows: [
					{
						driver_uuid: 'uuid-alice',
						driver_name: 'Alice',
						class_name: 'A',
						stage_ms: 10000,
						penalty_ms: 0,
						position: 1,
						delta_p1: 0,
						delta_prev: null,
						dnf: false,
						synthetic: false
					}
				]
			}
		];
		const rows = buildRallyRows(stageData);
		expect(rows[0].driver_name).toBe('Alice');
		expect(rows[0].position).toBe(1);
		expect(rows[0].finished_stages).toBe(2);
		expect(rows[1].driver_name).toBe('Bob');
		expect(rows[1].position).toBe(2);
		expect(rows[1].finished_stages).toBe(1);
	});

	it('driver with more finished stages and faster total wins on both criteria', () => {
		// Diana: SS1=4000, SS2=3000 → total=7000, 2 stages
		// Bob: SS1=8000 → total=8000, 1 stage
		const stageData = [
			{
				name: 'SS1',
				status: 'closed' as const,
				rows: [
					{
						driver_uuid: 'uuid-diana',
						driver_name: 'Diana',
						class_name: 'A',
						stage_ms: 4000,
						penalty_ms: 0,
						position: 1,
						delta_p1: 0,
						delta_prev: null,
						dnf: false,
						synthetic: false
					},
					{
						driver_uuid: 'uuid-bob',
						driver_name: 'Bob',
						class_name: 'A',
						stage_ms: 8000,
						penalty_ms: 0,
						position: 2,
						delta_p1: 4000,
						delta_prev: 4000,
						dnf: false,
						synthetic: false
					}
				]
			},
			{
				name: 'SS2',
				status: 'closed' as const,
				rows: [
					{
						driver_uuid: 'uuid-diana',
						driver_name: 'Diana',
						class_name: 'A',
						stage_ms: 3000,
						penalty_ms: 0,
						position: 1,
						delta_p1: 0,
						delta_prev: null,
						dnf: false,
						synthetic: false
					}
				]
			}
		];
		const rows = buildRallyRows(stageData);
		expect(rows[0].driver_name).toBe('Diana');
		expect(rows[0].total_ms).toBe(7000);
		expect(rows[1].driver_name).toBe('Bob');
		expect(rows[1].total_ms).toBe(8000);
	});
});

describe('buildRallyRows — penalties', () => {
	it('sums penalty_ms across stages', () => {
		const stageData = buildLiveStages(
			[driver(1, 'Alice', 'A', 'tagA')],
			[stage(1), stage(2)],
			[start(1, 1, 0), start(1, 2, 100000)],
			[
				finish(1, 'tagA', 60000, false, 5000), // SS1: 60s raw + 5s penalty
				finish(2, 'tagA', 160000, false, 10000) // SS2: 60s raw + 10s penalty
			]
		);
		const rows = buildRallyRows(stageData);
		expect(rows[0].penalty_ms).toBe(15000);
	});

	it('penalty_ms is 0 when no penalties exist', () => {
		const stageData = buildLiveStages(
			[driver(1, 'Alice', 'A', 'tagA')],
			[stage(1)],
			[start(1, 1, 0)],
			[finish(1, 'tagA', 60000)]
		);
		const rows = buildRallyRows(stageData);
		expect(rows[0].penalty_ms).toBe(0);
	});
});

describe('buildRallyRows: live stage groups', () => {
	// Two closed stages for everyone; on the live SS3 only Alice and Bob have
	// finished. Carl and Dora are still out, so they have one stage fewer.
	const row = (uuid: string, stage_ms: number) => ({
		driver_uuid: uuid,
		driver_name: uuid,
		class_name: 'A',
		stage_ms,
		penalty_ms: 0,
		position: 0,
		delta_p1: null,
		delta_prev: null,
		dnf: false,
		synthetic: false
	});
	const stageData = [
		{
			name: 'SS1',
			status: 'closed' as const,
			rows: [row('alice', 100), row('bob', 110), row('carl', 90), row('dora', 95)]
		},
		{
			name: 'SS2',
			status: 'closed' as const,
			rows: [row('alice', 100), row('bob', 100), row('carl', 90), row('dora', 100)]
		},
		{ name: 'SS3', status: 'live' as const, rows: [row('alice', 100), row('bob', 100)] }
	];
	const rows = buildRallyRows(stageData);
	const by = (uuid: string) => rows.find((r) => r.driver_uuid === uuid)!;

	it('ranks drivers with more finished stages first, positions stay continuous', () => {
		expect(rows.map((r) => [r.driver_uuid, r.position])).toEqual([
			['alice', 1],
			['bob', 2],
			['carl', 3],
			['dora', 4]
		]);
	});

	it('marks the first driver of each stage-count group as its leader', () => {
		expect(rows.map((r) => r.group_leader)).toEqual([true, false, true, false]);
	});

	it('measures gaps within the group, never negative across groups', () => {
		expect(by('bob')).toMatchObject({ delta_p1: 10, delta_prev: 10 });
		// Carl leads the "2 stages" group: no gap, like P1
		expect(by('carl')).toMatchObject({ delta_p1: 0, delta_prev: null });
		expect(by('dora')).toMatchObject({ delta_p1: 15, delta_prev: 15 });
		for (const r of rows) {
			expect(r.delta_p1 ?? 0).toBeGreaterThanOrEqual(0);
			expect(r.delta_prev ?? 0).toBeGreaterThanOrEqual(0);
		}
	});

	it('is a single group once everyone has the same number of stages', () => {
		const done = buildRallyRows(stageData.slice(0, 2));
		expect(done.map((r) => r.group_leader)).toEqual([true, false, false, false]);
	});
});
