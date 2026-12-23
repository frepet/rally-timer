import { describe, expect, it } from 'vitest';

import { gapsToDriverAhead } from './gaps';

const row = (lap_count: number, ms: number | null, finished = true) => ({
	lap_count,
	ms,
	finished
});

describe('gapsToDriverAhead', () => {
	it('measures the time to the driver ahead on the same lap count', () => {
		expect(gapsToDriverAhead([row(3, 60_000), row(3, 61_500), row(3, 64_000)])).toEqual([
			0, 1500, 2500
		]);
	});

	it('is 0 when the lap count or the finish status differs', () => {
		expect(gapsToDriverAhead([row(3, 60_000), row(2, 61_000)])).toEqual([0, 0]);
		expect(gapsToDriverAhead([row(2, 60_000), row(2, 61_000, false)])).toEqual([0, 0]);
	});

	it('is 0 next to a driver without a time', () => {
		expect(gapsToDriverAhead([row(0, null, false), row(0, null, false)])).toEqual([0, 0]);
	});

	it('is null for unknown laps, comparing the next driver with the last known one', () => {
		expect(gapsToDriverAhead([row(3, 60_000), null, row(3, 61_000)])).toEqual([0, null, 1000]);
	});
});
