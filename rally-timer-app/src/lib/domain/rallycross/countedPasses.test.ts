import { expect, it } from 'vitest';

import { markCountedPasses } from './countedPasses';

const counted = (timestamps: number[], requiredLaps: number, cooldownMs: number): number[] =>
	markCountedPasses(timestamps, requiredLaps, cooldownMs)
		.filter((pass) => pass.counted)
		.map((pass) => pass.timestamp);

it('leaves out reads within the cooldown of the last counted one', () => {
	expect(counted([0, 5, 10, 14, 20], 10, 10)).toEqual([0, 10, 20]);
});

it('stops counting at the required number of laps but keeps every pass', () => {
	expect(counted([0, 10, 20, 30], 2, 5)).toEqual([0, 10]);
	expect(markCountedPasses([0, 10, 20, 30], 2, 5)).toHaveLength(4);
});
