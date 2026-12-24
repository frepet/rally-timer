import { expect, it } from 'vitest';

import { newPasses } from './newPasses';

const driver = (driver_id: number, lap_count: number) => ({ driver_id, lap_count });

it('tells laps from the pass that starts the clock', () => {
	expect(newPasses([driver(1, 1), driver(2, 1)], [driver(1, 2), driver(2, 1)])).toEqual(['lap']);
	expect(newPasses([], [driver(1, 0)])).toEqual(['clock_start']);
});

it('ignores a double read and a deleted lap', () => {
	expect(newPasses([driver(1, 3), driver(2, 3)], [driver(1, 3), driver(2, 2)])).toEqual([]);
});

it('ignores what was there when the page was opened, and a cleared session', () => {
	expect(newPasses(null, [driver(1, 3)])).toEqual([]);
	expect(newPasses([driver(1, 3)], [])).toEqual([]);
});
