import { expect, it } from 'vitest';

import { formatSigned } from './signed';

it('always shows a sign', () => {
	expect(formatSigned(5)).toBe('+5');
	expect(formatSigned(-3)).toBe('-3');
	expect(formatSigned(0)).toBe('±0');
});
