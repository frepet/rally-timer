import { describe, expect, it } from 'vitest';

import { filterDrivers, participantIdsAfterToggle } from './participants';

describe('participantIdsAfterToggle', () => {
	const drivers = [
		{ id: 1, active: true },
		{ id: 2, active: false }
	];

	it('returns the active ids with one driver switched, without mutating the input', () => {
		expect(participantIdsAfterToggle(drivers, 2, true)).toEqual([1, 2]);
		expect(participantIdsAfterToggle(drivers, 1, false)).toEqual([]);
		expect(drivers[1].active).toBe(false);
	});
});

describe('filterDrivers', () => {
	const drivers = [
		{ name: 'Anna', class_name: 'Group A' },
		{ name: 'Bo', class_name: null }
	];

	it('matches name or class, ignoring case and surrounding space', () => {
		expect(filterDrivers(drivers, ' ANN ').map((d) => d.name)).toEqual(['Anna']);
		expect(filterDrivers(drivers, 'group').map((d) => d.name)).toEqual(['Anna']);
		expect(filterDrivers(drivers, 'zzz')).toEqual([]);
	});

	it('keeps everyone for an empty query', () => {
		expect(filterDrivers(drivers, ' ')).toEqual(drivers);
	});
});
