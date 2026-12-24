import { expect, it } from 'vitest';

import { isShown, togglePicked } from './driverSelection';

it('shows everyone until someone is picked', () => {
	expect(isShown([], 1)).toBe(true);
	const picked = togglePicked([], 1);
	expect(isShown(picked, 1)).toBe(true);
	expect(isShown(picked, 2)).toBe(false);
});

it('adds more drivers, and shows everyone again when all are unpicked', () => {
	expect(togglePicked([1], 2)).toEqual([1, 2]);
	expect(togglePicked([1, 2], 1)).toEqual([2]);
	expect(isShown(togglePicked([2], 2), 1)).toBe(true);
});
