import { describe, expect, it } from 'vitest';

import { family } from './prometheus';

describe('family', () => {
	it('escapes label values', () => {
		const text = family('m', 'gauge', 'h', [{ labels: { name: 'a"b\\c\nd' }, value: 1 }]);
		expect(text).toContain('m{name="a\\"b\\\\c\\nd"} 1\n');
	});
});
