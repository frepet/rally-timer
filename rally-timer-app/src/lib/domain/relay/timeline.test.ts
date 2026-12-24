import { describe, expect, it } from 'vitest';

import { passes, rules, S, START, team } from './testFixtures';
import { teamTimeline } from './timeline';

describe('teamTimeline', () => {
	it('counts the race start to the first crossing as the out lap', () => {
		const { laps } = teamTimeline(
			team(1, ['A']),
			passes(1, [
				['A', 40],
				['A', 70],
				['A', 101]
			]),
			rules()
		);
		expect(laps.map((l) => [l.lap_ms, l.out_lap])).toEqual([
			[40 * S, true],
			[30 * S, false],
			[31 * S, false]
		]);
	});

	it('drops double reads of one tag inside the cooldown', () => {
		const { laps, crossings } = teamTimeline(
			team(1, ['A']),
			passes(1, [
				['A', 40],
				['A', 41],
				['A', 44.9],
				['A', 70]
			]),
			rules()
		);
		expect(laps.map((l) => l.lap_ms)).toEqual([40 * S, 30 * S]);
		expect(crossings).toHaveLength(2);
	});

	it('handles the documented change example', () => {
		// A ends a lap at 1000 s; window 180 s. B at 1150 s is nullified, 1210 s
		// starts B's stint, 1260 s is B's first (regular) lap of 50 s.
		const { laps, crossings } = teamTimeline(
			team(1, ['A', 'B']),
			passes(1, [
				['A', 970],
				['A', 1000],
				['B', 1150],
				['B', 1210],
				['B', 1260]
			]),
			rules()
		);
		expect(crossings.map((c) => c.kind)).toEqual(['lap', 'lap', 'nullified', 'stint_start', 'lap']);
		expect(laps.at(-1)).toMatchObject({ driver_id: 101, lap_ms: 50 * S, out_lap: false });
		expect(laps.reduce((sum, l) => sum + l.lap_ms, 0)).toBe((970 + 30 + 50) * S);
	});

	it('allows a change exactly at the window and nullifies one millisecond earlier', () => {
		const base = passes(1, [['A', 30]]);
		const at = { tag: '1-B', timestamp: START + 30 * S + 180 * S };
		const early = { tag: '1-B', timestamp: START + 30 * S + 180 * S - 1 };
		expect(teamTimeline(team(1, ['A', 'B']), [...base, at], rules()).crossings[1].kind).toBe(
			'stint_start'
		);
		expect(teamTimeline(team(1, ['A', 'B']), [...base, early], rules()).crossings[1].kind).toBe(
			'nullified'
		);
	});

	it('keeps counting the outgoing driver while a teammate warms tyres', () => {
		const { laps, crossings } = teamTimeline(
			team(1, ['A', 'B']),
			passes(1, [
				['A', 30],
				['B', 45],
				['A', 60],
				['B', 75],
				['A', 90]
			]),
			rules()
		);
		expect(crossings.map((c) => c.kind)).toEqual(['lap', 'nullified', 'lap', 'nullified', 'lap']);
		expect(laps.every((l) => l.driver_id === 100)).toBe(true);
	});

	it('measures the window from the last accepted crossing, never from a nullified one', () => {
		// B's nullified crossing at 200 s does not restart the window: 211 s is
		// 181 s after A's last lap, so it starts B's stint.
		const { crossings } = teamTimeline(
			team(1, ['A', 'B']),
			passes(1, [
				['A', 30],
				['B', 200],
				['B', 211]
			]),
			rules()
		);
		expect(crossings.map((c) => c.kind)).toEqual(['lap', 'nullified', 'stint_start']);
	});

	it('applies the window to a change back to the previous driver', () => {
		const { crossings } = teamTimeline(
			team(1, ['A', 'B']),
			passes(1, [
				['A', 30],
				['B', 300], // stint start
				['A', 400], // 60 s after B's last lap → nullified
				['B', 340], // B lap
				['A', 600] // 260 s after B's last lap → stint start for A
			]),
			rules()
		);
		expect(crossings.map((c) => [c.timestamp - START, c.kind])).toEqual([
			[30 * S, 'lap'],
			[300 * S, 'stint_start'],
			[340 * S, 'lap'],
			[400 * S, 'nullified'],
			[600 * S, 'stint_start']
		]);
	});

	it('ignores passes before the start, after the close and from other tags', () => {
		const { laps } = teamTimeline(
			team(1, ['A']),
			[
				{ tag: '1-A', timestamp: START - 10 * S },
				{ tag: '2-A', timestamp: START + 20 * S },
				{ tag: 'UNKNOWN', timestamp: START + 25 * S },
				...passes(1, [
					['A', 30],
					['A', 60],
					['A', 90]
				])
			],
			rules({ closed_at: START + 60 * S })
		);
		expect(laps.map((l) => l.end_ms - START)).toEqual([30 * S, 60 * S]);
	});

	it('counts a pass exactly at the start and exactly at the close', () => {
		const { laps } = teamTimeline(
			team(1, ['A']),
			[
				{ tag: '1-A', timestamp: START },
				{ tag: '1-A', timestamp: START + 60 * S }
			],
			rules({ closed_at: START + 60 * S })
		);
		expect(laps.map((l) => l.lap_ms)).toEqual([0, 60 * S]);
	});

	it('sorts unordered input and breaks timestamp ties deterministically', () => {
		const list = passes(1, [
			['B', 30],
			['A', 30],
			['A', 60]
		]);
		const forward = teamTimeline(team(1, ['A', 'B']), list, rules());
		const reversed = teamTimeline(team(1, ['A', 'B']), [...list].reverse(), rules());
		expect(reversed).toEqual(forward);
		// Lower driver id (A) wins the tie and drives; B is nullified.
		expect(forward.crossings.map((c) => [c.driver_id, c.kind])).toEqual([
			[100, 'lap'],
			[101, 'nullified'],
			[100, 'lap']
		]);
	});

	it('the first team member to cross after the start signal is the starting driver', () => {
		const { crossings } = teamTimeline(
			team(1, ['A', 'B']),
			passes(1, [
				['B', 25],
				['A', 30],
				['B', 55]
			]),
			rules()
		);
		expect(crossings.map((c) => [c.driver_id, c.kind])).toEqual([
			[101, 'lap'],
			[100, 'nullified'],
			[101, 'lap']
		]);
	});

	it('with no change window a teammate crossing hands over immediately', () => {
		const { crossings } = teamTimeline(
			team(1, ['A', 'B']),
			passes(1, [
				['A', 30],
				['B', 31],
				['B', 61]
			]),
			rules({ min_change_ms: 0 })
		);
		expect(crossings.map((c) => c.kind)).toEqual(['lap', 'stint_start', 'lap']);
	});
});
