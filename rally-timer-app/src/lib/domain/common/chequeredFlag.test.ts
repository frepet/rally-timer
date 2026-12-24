import { describe, expect, it } from 'vitest';

import { countLaps, flagTime } from './chequeredFlag';

describe('flagTime', () => {
	it('is when the first one completes the distance', () => {
		expect(flagTime([[10, 20], [5, 25], [1]], 2)).toBe(20);
	});

	it('is null while nobody has', () => {
		expect(flagTime([[10], []], 2)).toBeNull();
	});
});

describe('countLaps', () => {
	const lapEnds = [10, 20, 30, 40];

	it('stops at the full distance', () => {
		expect(countLaps(lapEnds, 3, null)).toEqual({ count: 3, finished: true });
	});

	it('stops at the first lap after the flag', () => {
		expect(countLaps(lapEnds, 10, 25)).toEqual({ count: 3, finished: true });
	});

	it('counts a lap that ends exactly at the flag', () => {
		expect(countLaps(lapEnds, 10, 20)).toEqual({ count: 2, finished: true });
	});

	it('is not finished before either', () => {
		expect(countLaps(lapEnds, 10, 45)).toEqual({ count: 4, finished: false });
		expect(countLaps([], 1, null)).toEqual({ count: 0, finished: false });
	});
});
