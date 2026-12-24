import { beforeEach, expect, it, vi } from 'vitest';

import { fetchTrainingDriverInputs } from './trainingQueries';

const m = vi.hoisted(() => ({ sql: vi.fn() }));
vi.mock('$lib/server/db', () => ({ sql: m.sql }));
beforeEach(() => vi.clearAllMocks());

it('includes every known driver in training without requiring event participation', async () => {
	m.sql.mockResolvedValue([
		{
			gate_event_id: 1,
			timestamp: '1000',
			tag: 'car',
			rssi: null,
			driver_id: 2,
			driver_name: 'Driver',
			class_id: 3,
			class_name: 'A'
		}
	]);
	const result = await fetchTrainingDriverInputs({ started_at: 1 }, 42);
	expect(result[0].passes).toHaveLength(1);
	const query = m.sql.mock.calls[0];
	expect(query[0].join('')).toContain('gate_event_events');
	expect(query[0].join('')).not.toContain('event_participants');
	expect(query.slice(1)).toContain(42);
});
