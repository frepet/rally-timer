import { beforeEach, expect, it, vi } from 'vitest';

import { registerGate } from './gateRegistration';

const m = vi.hoisted(() => ({ sql: vi.fn() }));
vi.mock('$lib/server/db', () => ({ sql: m.sql }));

const registration = {
	id: 'ce728083-32ee-4d99-b97c-437f8300971f',
	name: 'Gate-ce728083',
	public_key: 'test-public-key'
};

beforeEach(() => m.sql.mockReset());

it('does not overwrite an admin-edited gate name on re-registration', async () => {
	m.sql.mockResolvedValueOnce([{ status: 'accepted' }]);

	expect(await registerGate(registration)).toEqual({ created: false, status: 'accepted' });
	expect(m.sql).toHaveBeenCalledTimes(1);
	const update = m.sql.mock.calls[0][0].join('?');
	expect(update).toMatch(/UPDATE gates SET/);
	expect(update).not.toMatch(/\bname\s*=/);
});

it('adds an unknown gate as pending', async () => {
	m.sql.mockResolvedValueOnce([]).mockResolvedValueOnce([{ status: 'pending' }]);

	expect(await registerGate(registration)).toEqual({ created: true, status: 'pending' });
	expect(m.sql.mock.calls[1][0].join('?')).toMatch(/INSERT INTO gates/);
});

it('refuses a known gate with another key', async () => {
	m.sql.mockResolvedValue([]);
	await expect(registerGate(registration)).rejects.toMatchObject({ status: 409 });
});
