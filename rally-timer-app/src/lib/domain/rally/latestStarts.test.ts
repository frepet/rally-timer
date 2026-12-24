import { expect, it } from 'vitest';

import { latestStarts } from './latestStarts';

it("keeps each driver's latest start, in the given order", () => {
	const early = { driver_id: 1, ts_ms: 100 };
	const other = { driver_id: 2, ts_ms: 200 };
	const restart = { driver_id: 1, ts_ms: 300 };
	expect(latestStarts([early, other, restart])).toEqual([other, restart]);
	expect(latestStarts([restart, other, early])).toEqual([restart, other]);
});
