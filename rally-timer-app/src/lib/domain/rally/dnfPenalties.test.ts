import { describe, expect, it } from 'vitest';

import {
	DNF_FALLBACK_MS,
	DNF_PENALTY_MS,
	dnfPenaltyMs,
	dnfPlaceholders,
	type StageStarter
} from './dnfPenalties';

describe('dnfPenaltyMs', () => {
	it('returns slowest + 30 s when at least one driver in the class finished', () => {
		expect(dnfPenaltyMs(8000)).toBe(8000 + DNF_PENALTY_MS);
	});

	it('returns the fallback when nobody in the class finished', () => {
		expect(dnfPenaltyMs(undefined)).toBe(DNF_FALLBACK_MS);
	});

	it('treats slowest = 0 ms as a valid finish (does not fall back)', () => {
		expect(dnfPenaltyMs(0)).toBe(DNF_PENALTY_MS);
	});
});

describe('dnfPlaceholders', () => {
	const start = (driver_id: number, ts_ms: number, class_id = 1): StageStarter => ({
		driver_id,
		class_id,
		tag: `tag${driver_id}`,
		ts_ms
	});
	const finish = (driver_id: number, timestamp: number) => ({ tag: `tag${driver_id}`, timestamp });

	it('needs no placeholders when every starter finished', () => {
		expect(dnfPlaceholders([start(1, 1000)], [finish(1, 5000)])).toEqual([]);
		expect(dnfPlaceholders([], [])).toEqual([]);
	});

	it('adds the penalty to the slowest finisher in the same class', () => {
		const starts = [start(1, 0), start(2, 1000), start(3, 2000), start(4, 0, 2)];
		const finishes = [finish(1, 5000), finish(2, 8000), finish(4, 90_000)];
		expect(dnfPlaceholders(starts, finishes)).toEqual([
			{ driver_id: 3, tag: 'tag3', timestamp: 2000 + 7000 + DNF_PENALTY_MS }
		]);
	});

	it('uses the fallback time when nobody in the class finished', () => {
		expect(dnfPlaceholders([start(1, 1000)], [])).toEqual([
			{ driver_id: 1, tag: 'tag1', timestamp: 1000 + DNF_FALLBACK_MS }
		]);
	});

	it('measures from the latest start and ignores finishes before it', () => {
		const starts = [start(1, 1000), start(1, 6000), start(2, 0)];
		const finishes = [finish(1, 5000), finish(2, 4000)];
		expect(dnfPlaceholders(starts, finishes)).toEqual([
			{ driver_id: 1, tag: 'tag1', timestamp: 6000 + 4000 + DNF_PENALTY_MS }
		]);
	});

	it('uses the first finish after the start, so later double reads do not count', () => {
		const starts = [start(1, 0), start(2, 0)];
		const finishes = [finish(1, 9000), finish(1, 3000)];
		expect(dnfPlaceholders(starts, finishes)[0].timestamp).toBe(3000 + DNF_PENALTY_MS);
	});
});
