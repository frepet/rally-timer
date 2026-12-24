import { expect, it } from 'vitest';

import { ADMIN_ROLE, hasAdminRole } from './adminRole';

const admin = { roles: [ADMIN_ROLE] };

it('accepts the role for this app or for the whole login server', () => {
	expect(hasAdminRole({ resource_access: { app: admin } }, 'app')).toBe(true);
	expect(hasAdminRole({ realm_access: admin }, 'app')).toBe(true);
});

it('refuses other roles, and the role for another app', () => {
	expect(hasAdminRole({}, 'app')).toBe(false);
	expect(hasAdminRole({ realm_access: { roles: ['viewer'] } }, 'app')).toBe(false);
	expect(hasAdminRole({ resource_access: { other: admin } }, 'app')).toBe(false);
});
