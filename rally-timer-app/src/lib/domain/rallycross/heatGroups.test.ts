import { describe, expect, it } from 'vitest';

import { suggestNextHeatGroups } from './heatGroups';

describe('suggestNextHeatGroups', () => {
	const candidate = (
		driver_id: number,
		class_name: string,
		best_total_ms: number | null,
		heatCount = 0
	) => ({
		driver_id,
		driver_name: `D${driver_id}`,
		class_id: 1,
		class_name,
		best_total_ms,
		best_total_laps: best_total_ms !== null ? 30 : null,
		heat_count: heatCount
	});

	it('sorts by class then heat count then best time, then slices into groups', () => {
		const candidates = [
			candidate(1, 'A', 100000, 0),
			candidate(2, 'A', 110000, 0),
			candidate(3, 'A', 120000, 0),
			candidate(4, 'A', 130000, 0),
			candidate(5, 'A', 140000, 0),
			candidate(6, 'A', null, 0)
		];
		expect(suggestNextHeatGroups(candidates, 4)).toEqual([
			[1, 2, 3, 4],
			[5, 6]
		]);
	});

	it('prioritises drivers with fewer heats driven', () => {
		const candidates = [
			candidate(1, 'A', 100000, 2), // 2 heats — should go last
			candidate(2, 'A', 90000, 1), // 1 heat — middle
			candidate(3, 'A', 80000, 0) // 0 heats — first
		];
		expect(suggestNextHeatGroups(candidates, 2)).toEqual([[3, 2], [1]]);
	});

	it('sorts by class before heat count', () => {
		const candidates = [
			candidate(1, 'B', 100000, 0),
			candidate(2, 'A', 200000, 1), // class A but more heats
			candidate(3, 'A', 110000, 0)
		];
		// class A before B; within A: 0 heats first; within same heat count: best time first
		expect(suggestNextHeatGroups(candidates, 2)).toEqual([[3, 2], [1]]);
	});

	it('puts null best_total_ms last within same heat count', () => {
		const candidates = [candidate(1, 'A', null, 1), candidate(2, 'A', 100000, 1)];
		expect(suggestNextHeatGroups(candidates, 4)).toEqual([[2, 1]]);
	});

	it('ranks a full-distance best total above a faster lapped one', () => {
		const candidates = [
			{ ...candidate(1, 'A', 470000, 1), best_total_laps: 27 },
			{ ...candidate(2, 'A', 490000, 1), best_total_laps: 30 }
		];
		expect(suggestNextHeatGroups(candidates, 1)).toEqual([[2], [1]]);
	});

	it('returns a single group when all fit', () => {
		const candidates = [candidate(1, 'A', 100000), candidate(2, 'A', 110000)];
		expect(suggestNextHeatGroups(candidates, 4)).toEqual([[1, 2]]);
	});
});
