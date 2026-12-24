import { beforeEach, expect, it, vi } from 'vitest';

import { sql } from '$lib/server/db';

import { fetchClosedHeatResults } from './heatResultQueries';

const m = vi.hoisted(() => ({ sql: vi.fn() }));
vi.mock('$lib/server/db', () => ({ sql: m.sql }));
beforeEach(() => vi.clearAllMocks());

it('retains rallycross timed results after gate release', async () => {
	m.sql.mockImplementation(async (strings: TemplateStringsArray) => {
		const q = strings.join('');
		if (q.includes('FROM rallycross_heats'))
			return [{ id: 1, number: 1, required_laps: 1, started_at: 1000, closed_at: 4000 }];
		if (q.includes('FROM rallycross_heat_entries'))
			return [
				{
					driver_id: 2,
					driver_name: 'Driver',
					class_id: 3,
					class_name: 'A',
					driver_uuid: 'person',
					tag: 'car',
					ts_ms: 1000,
					dnf: false,
					dnf_time_ms: null,
					manual_position: null
				}
			];
		return [{ tag: 'car', timestamp: 2000 }];
	});
	const result = await fetchClosedHeatResults(42, 100, sql);
	expect(result[0].finished).toBe(true);
	const passes = m.sql.mock.calls.find((c) => c[0].join('').includes('FROM gate_events'));
	expect(passes![0].join('')).toContain('gate_event_events');
	expect(passes!.slice(1)).toContain(42);
});
