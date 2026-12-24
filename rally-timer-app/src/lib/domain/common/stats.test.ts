import { describe, expect, it } from 'vitest';

import { median, minOrNull, roundedMedian, sum } from './stats';

describe('median', () => {
	it('returns null for no values', () => {
		expect(median([])).toBeNull();
	});

	it('returns the middle value of an odd count, whatever the input order', () => {
		expect(median([9, 1, 5])).toBe(5);
	});

	it('averages the two middle values of an even count without rounding', () => {
		expect(median([1, 2, 3, 4])).toBe(2.5);
	});

	it('does not reorder its input', () => {
		const values = [3, 1, 2];
		median(values);
		expect(values).toEqual([3, 1, 2]);
	});
});

describe('roundedMedian', () => {
	it('rounds a half up', () => {
		expect(roundedMedian([1, 2])).toBe(2);
	});

	it('returns null for no values', () => {
		expect(roundedMedian([])).toBeNull();
	});
});

describe('sum', () => {
	it('adds the values and is 0 for none', () => {
		expect(sum([1, 2, 3])).toBe(6);
		expect(sum([])).toBe(0);
	});
});

describe('minOrNull', () => {
	it('returns the smallest value, or null for none', () => {
		expect(minOrNull([3, 1, 2])).toBe(1);
		expect(minOrNull([])).toBeNull();
	});
});
