import { expect, it } from 'vitest';

import { driverOnTrack } from './onTrack';
import type { RelayStanding } from './race';

const team = (overrides: Partial<RelayStanding>): RelayStanding =>
	({
		finished: false,
		dnf: false,
		current_driver_id: 2,
		drivers: [{ driver_id: 1 }, { driver_id: 2 }],
		...overrides
	}) as RelayStanding;

it('is the driver of the last crossing', () => {
	expect(driverOnTrack(team({}))?.driver_id).toBe(2);
});

it('is nobody before the first crossing or when the race is over for the team', () => {
	expect(driverOnTrack(team({ current_driver_id: null }))).toBeNull();
	expect(driverOnTrack(team({ finished: true }))).toBeNull();
	expect(driverOnTrack(team({ dnf: true }))).toBeNull();
});
