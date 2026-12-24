import { beforeEach, expect, it, vi } from 'vitest';

import type { Sql } from '$lib/server/db';

import { assignGate, releaseGate, replaceEventGate } from './gateAssignments';

vi.mock('$lib/server/db', () => ({ sql: vi.fn() }));
const event = { id: 1, type: 'rally', name: 'A', created_at: 1, is_locked: false };
let queries: string[];
let locked = false;
let owner = 1;
const tx = vi.fn(async (strings: TemplateStringsArray, ..._values: unknown[]) => {
	const query = strings.join('?');
	queries.push(query);
	if (query.includes('FROM events')) return [{ ...event, is_locked: locked }];
	if (query.includes('FROM gates')) return [{ id: 'gate' }];
	if (query.includes('FROM gate_assignments'))
		return [
			{ id: 1, gate_id: 'gate', event_id: owner, stage_id: 5, assigned_at: 0, released_at: null }
		];
	if (query.includes('FROM stages')) return [{ id: 5 }];
	return [];
});
beforeEach(() => {
	queries = [];
	locked = false;
	owner = 1;
	tx.mockClear();
});
it('rejects assigning an occupied gate to a different event without changing ownership', async () => {
	await expect(assignGate(tx as unknown as Sql, 'gate', 2, 5)).rejects.toMatchObject({
		status: 409
	});
	expect(queries.some((q) => q.includes('INSERT INTO gate_assignments'))).toBe(false);
});
it('refuses to release a gate from a locked event', async () => {
	locked = true;
	await expect(releaseGate(tx as unknown as Sql, 'gate', 1)).rejects.toMatchObject({ status: 409 });
});

it('keeps the assignment of a gate that is chosen again', async () => {
	await replaceEventGate(tx as unknown as Sql, 1, 'gate');
	expect(queries.filter((q) => /INSERT|UPDATE/.test(q))).toEqual([]);
});
