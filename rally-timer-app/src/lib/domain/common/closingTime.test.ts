import { expect, it } from 'vitest';

import { closingTime } from './closingTime';

it('is the later of now and the latest pass', () => {
	expect(closingTime(100, [])).toBe(100);
	expect(closingTime(100, [80, 90])).toBe(100);
	expect(closingTime(100, [120, 90])).toBe(120);
});
