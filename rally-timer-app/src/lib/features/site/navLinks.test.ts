import { expect, it } from 'vitest';

import { isActiveLink } from './navLinks';

it('marks a link active on its own page and those below it', () => {
	const events = { href: '/events', label: '' };
	expect(isActiveLink(events, '/events')).toBe(true);
	expect(isActiveLink(events, '/events/1/manage')).toBe(true);
	expect(isActiveLink(events, '/eventsomething')).toBe(false);
	const home = { href: '/', label: '', exact: true };
	expect(isActiveLink(home, '/')).toBe(true);
	expect(isActiveLink(home, '/events')).toBe(false);
});
