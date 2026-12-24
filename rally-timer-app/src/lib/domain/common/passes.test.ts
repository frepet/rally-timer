import { describe, expect, it } from 'vitest';

import { filterByCooldown, filterTimestampsByCooldown } from './passes';

describe('filterTimestampsByCooldown', () => {
	it('returns empty when no passes', () => {
		expect(filterTimestampsByCooldown([], 1000)).toEqual([]);
	});

	it('keeps the first pass and drops anything within cooldown', () => {
		expect(filterTimestampsByCooldown([1000, 1500, 1900, 3000], 1000)).toEqual([1000, 3000]);
	});

	it('does not drop passes exactly at the cooldown boundary', () => {
		expect(filterTimestampsByCooldown([1000, 2000], 1000)).toEqual([1000, 2000]);
	});

	it('sorts unsorted input', () => {
		expect(filterTimestampsByCooldown([3000, 1000, 2500], 1000)).toEqual([1000, 2500]);
	});
});

describe('filterByCooldown', () => {
	const pass = (id: number, at: number) => ({ id, at });

	it('measures the cooldown from the previously kept item, not the previous item', () => {
		const kept = filterByCooldown([pass(1, 0), pass(2, 600), pass(3, 1100)], 1000, (p) => p.at);
		expect(kept.map((p) => p.id)).toEqual([1, 3]);
	});

	it('returns the original items, sorted, without touching the input', () => {
		const items = [pass(2, 5000), pass(1, 0)];
		expect(filterByCooldown(items, 1000, (p) => p.at)).toEqual([pass(1, 0), pass(2, 5000)]);
		expect(items[0].id).toBe(2);
	});
});
