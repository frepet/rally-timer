import { describe, expect, it } from 'vitest';

import { unassignedDrivers } from './unassignedDrivers';

describe('unassignedDrivers', () => {
	it('lists active participants that are in no team', () => {
		const drivers = [
			{ id: 1, active: true },
			{ id: 2, active: true },
			{ id: 3, active: false }
		];
		expect(unassignedDrivers(drivers, [{ members: [{ driver_id: 1 }] }])).toEqual([
			{ id: 2, active: true }
		]);
	});
});
