import type { RallyBundle } from '$lib/contracts/rally';
import { sql } from '$lib/server/db';

/** The drivers are the participants and those who left the event after driving a stage. */
export async function fetchRallyBundle(eventId: number): Promise<RallyBundle> {
	const [drivers, stages, start_events, finish_events] = await Promise.all([
		sql<RallyBundle['drivers']>`
			SELECT d.id, d.uuid::text AS uuid, d.name, d.tag AS rfid_tag, d.class_id,
			       c.name AS class_name
			FROM drivers d
			JOIN classes c ON c.id = d.class_id
			WHERE d.id IN (SELECT driver_id FROM event_participants WHERE event_id = ${eventId})
			   OR d.id IN (
				SELECT se.driver_id FROM start_events se
				JOIN stages s ON s.id = se.stage_id AND s.event_id = ${eventId}
			)
			ORDER BY c.start_priority DESC, d.name ASC
		`,
		sql<RallyBundle['stages']>`
			SELECT id, name, is_closed FROM stages WHERE event_id = ${eventId} ORDER BY id
		`,
		sql<RallyBundle['start_events']>`
			SELECT se.id, se.stage_id, se.driver_id, se.ts_ms AS ts
			FROM start_events se
			JOIN stages s ON s.id = se.stage_id AND s.event_id = ${eventId}
			ORDER BY se.ts_ms
		`,
		sql<RallyBundle['finish_events']>`
			SELECT fe.id, fe.stage_id, fe.timestamp AS ts, fe.tag, fe.dnf, fe.penalty_ms, fe.synthetic
			FROM finish_events fe
			JOIN stages s ON s.id = fe.stage_id AND s.event_id = ${eventId}
			ORDER BY fe.timestamp
		`
	]);
	return {
		drivers,
		stages,
		start_events: start_events.map((start) => ({ ...start, ts: Number(start.ts) })),
		finish_events: finish_events.map((finish) => ({
			...finish,
			ts: Number(finish.ts),
			penalty_ms: Number(finish.penalty_ms)
		}))
	};
}
