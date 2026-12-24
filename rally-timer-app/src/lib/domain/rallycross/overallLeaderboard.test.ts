import { describe, expect, it } from 'vitest';

import type { HeatResult } from './heat';
import { buildOverallLeaderboard, heatPlacings } from './overallLeaderboard';

describe('heatPlacings', () => {
	const mkResult = (
		driver_id: number,
		driver_name: string,
		class_id: number,
		total_ms: number | null,
		finished: boolean,
		lap_count = 1,
		manual_position: number | null = null
	): HeatResult => ({
		driver_id,
		driver_name,
		class_id,
		class_name: `C${class_id}`,
		tag: driver_name,
		heat_number: 1,
		laps: [],
		lap_count,
		total_ms,
		best_lap_ms: null,
		finished,
		laps_down: finished ? 0 : null,
		dnf: false,
		dnf_time_ms: null,
		manual_position
	});

	it('1st of 3 gets 3 pts, last gets 1 pt', () => {
		const pts = heatPlacings([
			mkResult(1, 'Fast', 1, 100000, true),
			mkResult(2, 'Mid', 1, 120000, true),
			mkResult(3, 'Slow', 1, 140000, true)
		]);
		expect(pts.get(1)?.points).toBe(3);
		expect(pts.get(2)?.points).toBe(2);
		expect(pts.get(3)?.points).toBe(1);
	});

	it('points are overall across all classes', () => {
		// 3 drivers from different classes race together
		const pts = heatPlacings([
			mkResult(1, 'A1', 1, 100000, true), // 1st overall → 3 pts
			mkResult(2, 'B1', 2, 200000, true), // 3rd overall → 1 pt
			mkResult(3, 'C1', 3, 150000, true) // 2nd overall → 2 pts
		]);
		expect(pts.get(1)?.points).toBe(3);
		expect(pts.get(3)?.points).toBe(2);
		expect(pts.get(2)?.points).toBe(1);
	});

	it('awards points by manual_position order', () => {
		const pts = heatPlacings([
			mkResult(1, 'Third', 1, null, true, 0, 3),
			mkResult(2, 'First', 1, null, true, 0, 1),
			mkResult(3, 'Second', 1, null, true, 0, 2)
		]);
		expect(pts.get(2)?.points).toBe(3); // 1st place
		expect(pts.get(3)?.points).toBe(2); // 2nd place
		expect(pts.get(1)?.points).toBe(1); // 3rd place
	});
});

describe('buildOverallLeaderboard', () => {
	const mkResult = (
		driver_id: number,
		driver_name: string,
		heat_number: number,
		total_ms: number | null,
		finished: boolean,
		class_id = 1,
		manual_position: number | null = null
	): HeatResult => ({
		driver_id,
		driver_name,
		class_id,
		class_name: `C${class_id}`,
		tag: driver_name,
		heat_number,
		laps: [],
		lap_count: finished ? 3 : 1,
		total_ms,
		best_lap_ms: total_ms ? total_ms / 3 : null,
		finished,
		laps_down: finished ? 0 : null,
		dnf: false,
		dnf_time_ms: null,
		manual_position
	});

	it('prefers the heat with more laps over a faster lapped finish for the best total', () => {
		const lapped = { ...mkResult(1, 'Alice', 2, 120000, true), lap_count: 2, laps_down: 1 };
		const board = buildOverallLeaderboard([mkResult(1, 'Alice', 1, 180000, true), lapped]);
		expect(board[0].best_total_ms).toBe(180000);
		expect(board[0].best_total_laps).toBe(3);
		expect(board[0].best_heat_number).toBe(1);
	});

	it('gives a lapped finisher a best total with their lap count', () => {
		const lapped = { ...mkResult(1, 'Kent', 1, 490000, true), lap_count: 27, laps_down: 3 };
		const board = buildOverallLeaderboard([lapped]);
		expect(board[0].best_total_ms).toBe(490000);
		expect(board[0].best_total_laps).toBe(27);
	});

	it('flags whether the best total is full distance', () => {
		const lapped = { ...mkResult(2, 'Kent', 1, 490000, true), lap_count: 27, laps_down: 3 };
		const leader = { ...mkResult(1, 'Fredrik', 1, 486000, true), lap_count: 30 };
		const board = buildOverallLeaderboard([leader, lapped]);
		expect(board.map((r) => [r.driver_name, r.best_total_full_distance])).toEqual([
			['Fredrik', true],
			['Kent', false]
		]);
	});

	it('breaks a points tie on laps before time', () => {
		// Alice wins heat 1 (2p) and is last in heat 2 (1p); Bob the reverse.
		const heatResults = [
			{ ...mkResult(1, 'Alice', 1, 490000, true), lap_count: 30 },
			{ ...mkResult(2, 'Bob', 1, 479000, true), lap_count: 27, laps_down: 3 },
			{ ...mkResult(2, 'Bob', 2, 485000, true), lap_count: 27, laps_down: 0 },
			{ ...mkResult(1, 'Alice', 2, 470000, true), lap_count: 26, laps_down: 1 }
		];
		const board = buildOverallLeaderboard(heatResults);
		expect(board.map((r) => [r.driver_name, r.total_points])).toEqual([
			['Alice', 3],
			['Bob', 3]
		]);
	});

	it('takes the median lap over every heat, leaving out each out lap', () => {
		const heatResults = [
			{ ...mkResult(1, 'Alice', 1, 56000, true), laps: [20000, 10000, 12000, 14000] },
			{ ...mkResult(1, 'Alice', 2, 49000, true), laps: [25000, 11000, 13000] }
		];
		expect(buildOverallLeaderboard(heatResults)[0].median_lap_ms).toBe(12000);
	});

	it('median lap is null without timed laps', () => {
		const board = buildOverallLeaderboard([mkResult(1, 'Alice', 1, null, true, 1, 1)]);
		expect(board[0].median_lap_ms).toBeNull();
	});

	it('picks best total_ms across heats per driver', () => {
		const heatResults = [
			mkResult(1, 'Alice', 1, 180000, true),
			mkResult(1, 'Alice', 2, 160000, true), // better heat
			mkResult(2, 'Bob', 1, 170000, true)
		];
		const board = buildOverallLeaderboard(heatResults);
		const alice = board.find((r) => r.driver_name === 'Alice')!;
		expect(alice.best_total_ms).toBe(160000);
		expect(alice.best_heat_number).toBe(2);
	});

	it('ranks by total_points descending', () => {
		// Single heat, 3 drivers same class: Fast=3pts, Mid=2pts, Slow=1pt
		const heatResults = [
			mkResult(1, 'Slow', 1, 200000, true),
			mkResult(2, 'Fast', 1, 150000, true),
			mkResult(3, 'Mid', 1, 175000, true)
		];
		const board = buildOverallLeaderboard(heatResults);
		expect(board.map((r) => r.driver_name)).toEqual(['Fast', 'Mid', 'Slow']);
		expect(board[0].total_points).toBe(3);
		expect(board[2].total_points).toBe(1);
	});

	it('accumulates points across multiple heats', () => {
		// Heat 1: Alice 1st (2pts), Bob 2nd (1pt)
		// Heat 2: Bob 1st (2pts), Alice 2nd (1pt)
		// Total: Alice=3, Bob=3 → tie broken by best_total_ms
		const heatResults = [
			mkResult(1, 'Alice', 1, 100000, true),
			mkResult(2, 'Bob', 1, 120000, true),
			mkResult(2, 'Bob', 2, 90000, true),
			mkResult(1, 'Alice', 2, 110000, true)
		];
		const board = buildOverallLeaderboard(heatResults);
		expect(board[0].total_points).toBe(3);
		expect(board[1].total_points).toBe(3);
		// Both have 3 pts; best_total_ms: Alice=100000, Bob=90000 → Bob wins tiebreaker
		expect(board[0].driver_name).toBe('Bob');
	});

	it('drivers with finished heats rank above those without', () => {
		const heatResults = [
			mkResult(1, 'Partial', 1, null, false),
			mkResult(2, 'Finisher', 1, 180000, true)
		];
		const board = buildOverallLeaderboard(heatResults);
		expect(board[0].driver_name).toBe('Finisher');
	});

	it('accumulates points from manual heats; best_total_ms stays null', () => {
		const heatResults = [
			mkResult(1, 'Alice', 1, null, true, 1, 1), // 1st manual → 2 pts
			mkResult(2, 'Bob', 1, null, true, 1, 2) // 2nd manual → 1 pt
		];
		const board = buildOverallLeaderboard(heatResults);
		expect(board[0].driver_name).toBe('Alice');
		expect(board[0].total_points).toBe(2);
		expect(board[0].best_total_ms).toBeNull();
		expect(board[1].total_points).toBe(1);
	});

	it('timed best_total_ms beats null in tiebreak', () => {
		// Alice: 1st in timed heat (total 150000ms) → 2 pts
		// Bob:   1st in manual heat (no time)       → 2 pts
		// Tie on points; Alice has best_total_ms so she wins tiebreak
		const heatResults = [
			mkResult(1, 'Alice', 1, 150000, true, 3, null),
			mkResult(2, 'Bob', 2, null, true, 1, 1)
		];
		const board = buildOverallLeaderboard(heatResults);
		expect(board[0].driver_name).toBe('Alice');
	});

	it('best_lap_ms is the minimum best_lap_ms across all heats', () => {
		// mkResult sets best_lap_ms = total_ms / 3
		// Alice heat 1: total=180000 → best_lap_ms=60000
		// Alice heat 2: total=150000 → best_lap_ms=50000  ← better
		// Bob heat 1:   total=170000 → best_lap_ms≈56667
		const heatResults = [
			mkResult(1, 'Alice', 1, 180000, true),
			mkResult(1, 'Alice', 2, 150000, true),
			mkResult(2, 'Bob', 1, 170000, true)
		];
		const board = buildOverallLeaderboard(heatResults);
		const alice = board.find((r) => r.driver_name === 'Alice')!;
		expect(alice.best_lap_ms).toBe(50000); // 150000 / 3
	});

	it('best_lap_ms is null when no heat has timing data', () => {
		const heatResults = [mkResult(1, 'Alice', 1, null, true, 1, 1)];
		const board = buildOverallLeaderboard(heatResults);
		expect(board[0].best_lap_ms).toBeNull();
	});
});
