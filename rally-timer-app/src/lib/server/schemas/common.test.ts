import { describe, expect, it } from 'vitest';

import { idParam } from './common';

describe('idParam', () => {
	it('rejects zero and negatives', () => {
		expect(idParam.safeParse(0).success).toBe(false);
		expect(idParam.safeParse(-1).success).toBe(false);
		expect(idParam.safeParse('0').success).toBe(false);
	});

	it('accepts positive integers from string or number', () => {
		expect(idParam.parse('42')).toBe(42);
		expect(idParam.parse(7)).toBe(7);
	});
});
