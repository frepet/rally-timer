import { expect, it } from 'vitest';

import { requireId, requireUuid } from './params';

it('reads ids from the URL', () => {
	expect(requireId('12')).toBe(12);
	const uuid = '3f098ecf-6c5c-4f49-9ba1-28d6c09b881f';
	expect(requireUuid(uuid)).toBe(uuid);
});

it.each([undefined, null, '', 'abc', '-1', '1.5'])('answers 400 to the id %j', (value) => {
	expect(() => requireId(value)).toThrow(expect.objectContaining({ status: 400 }));
});

it('answers 400 to what is not a uuid', () => {
	expect(() => requireUuid('12')).toThrow(expect.objectContaining({ status: 400 }));
});
