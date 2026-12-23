import { expect, it } from 'vitest';

import { newPasses } from './newPasses';

const driver = (driver_id: number, lap_count: number, last_pass_ms: number | null) => ({
	driver_id,
	lap_count,
	last_pass_ms
});

it('tells laps from passes that only start the clock', () => {
	const before = [driver(1, 0, null), driver(2, 1, 100), driver(3, 1, 100)];
	const after = [driver(1, 0, 200), driver(2, 2, 200), driver(3, 1, 100)];
	expect(newPasses(before, after)).toEqual(['clock_start', 'lap']);
});

it('ignores drivers it has not seen before', () => {
	expect(newPasses([], [driver(1, 3, 100)])).toEqual([]);
});

it('ignores a cleared session', () => {
	expect(newPasses([driver(1, 3, 100)], [driver(1, 0, null)])).toEqual([]);
});
