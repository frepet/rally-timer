import { SECOND_MS } from '$lib/domain/common/duration';
import { sql } from '$lib/server/db';

import { family } from './prometheus';

/** Read from the database at scrape time. */
export interface DomainState {
	gates: { id: string; name: string | null; lastSeenMs: number }[];
	events: { type: string; locked: boolean; count: number }[];
}

export function renderDomainMetrics(d: DomainState): string {
	return (
		family(
			'rally_timer_gate_last_seen_timestamp_seconds',
			'gauge',
			'Unix time a gate last sent a pass or heartbeat.',
			d.gates.map((g) => ({
				labels: { gate_id: g.id, name: g.name ?? '' },
				value: g.lastSeenMs / SECOND_MS
			}))
		) +
		family(
			'rally_timer_events',
			'gauge',
			'Events by type and state (open or locked, i.e. submitted).',
			d.events.map((e) => ({
				labels: { type: e.type, state: e.locked ? 'locked' : 'open' },
				value: e.count
			}))
		)
	);
}

export async function loadDomainState(): Promise<DomainState> {
	const gates = await sql<{ id: string; name: string | null; last_seen: string }[]>`
		SELECT id, name, last_seen FROM gates
	`;
	const events = await sql<{ type: string; is_locked: boolean; count: string }[]>`
		SELECT type, is_locked, count(*) AS count FROM events GROUP BY type, is_locked
	`;
	return {
		gates: gates.map((g) => ({ id: g.id, name: g.name, lastSeenMs: Number(g.last_seen) })),
		events: events.map((e) => ({ type: e.type, locked: e.is_locked, count: Number(e.count) }))
	};
}
