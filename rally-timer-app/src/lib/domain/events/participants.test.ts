import { describe, expect, it } from 'vitest';

import { filterDrivers } from './participants';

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
