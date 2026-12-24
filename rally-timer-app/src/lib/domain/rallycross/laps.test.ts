import { describe, expect, it } from 'vitest';

import { computeLaps } from './laps';

describe('computeLaps', () => {
	it('returns empty when no passes after start', () => {
		expect(computeLaps([100, 500], 1000, 1000)).toEqual([]);
	});

	it('lap 1 = first pass - startedAt; lap N = pass N - pass N-1', () => {
		expect(computeLaps([1500, 3000, 4500], 1000, 1000)).toEqual([500, 1500, 1500]);
	});

	it('drops double-blip passes via cooldown', () => {
		expect(computeLaps([1050, 1100, 3000], 1000, 1000)).toEqual([50, 1950]);
	});

	it('ignores passes before startedAt', () => {
		expect(computeLaps([500, 900, 1500, 3000], 1000, 1000)).toEqual([500, 1500]);
	});
});
