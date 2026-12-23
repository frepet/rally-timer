import {
	buildStageTimes,
	type FinishRow,
	type StageTimeResult,
	type StartRow
} from '$lib/domain/rally/stageTimes';
import { sql, type Sql } from '$lib/server/db';

/** Every driver's time on every stage of the event, penalties included. */
export async function fetchStageTimes(eventId: number, tx: Sql = sql): Promise<StageTimeResult[]> {
	const [starts, finishes] = await Promise.all([
		tx<StartRow[]>`
			SELECT
				se.driver_id,
				se.stage_id,
				se.ts_ms,
				d.uuid::text  AS driver_uuid,
				d.name        AS driver_name,
				d.tag         AS driver_tag,
				d.class_id,
				c.name        AS class_name,
				s.name        AS stage_name
			FROM start_events se
			JOIN drivers d ON d.id = se.driver_id
			JOIN classes c ON c.id = d.class_id
			JOIN stages  s ON s.id = se.stage_id AND s.event_id = ${eventId}
		`,
		tx<FinishRow[]>`
			SELECT fe.stage_id, fe.timestamp, fe.tag, fe.dnf, fe.penalty_ms, fe.synthetic
			FROM finish_events fe
			JOIN stages s ON s.id = fe.stage_id AND s.event_id = ${eventId}
		`
	]);
	return buildStageTimes(
		starts.map((start) => ({ ...start, ts_ms: Number(start.ts_ms) })),
		finishes.map((finish) => ({
			...finish,
			timestamp: Number(finish.timestamp),
			penalty_ms: Number(finish.penalty_ms)
		}))
	);
}
