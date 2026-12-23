import { describe, expect, it } from 'vitest';

import { moveItem, sameMembers } from './lists';

describe('moveItem', () => {
	it('swaps an item with its neighbour', () => {
		expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
		expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
	});

	it('does nothing at the ends', () => {
		expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
		expect(moveItem(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
	});
});

it('sameMembers ignores order', () => {
	expect(sameMembers([1, 2], [2, 1])).toBe(true);
	expect(sameMembers([1, 2], [1])).toBe(false);
	expect(sameMembers([], [])).toBe(true);
});
