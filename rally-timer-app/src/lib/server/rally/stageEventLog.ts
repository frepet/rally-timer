import type { StageTimingEvent } from '$lib/contracts/rally';
import { meanRssi, rssiDelta } from '$lib/domain/common/rssi';
import { toNumber } from '$lib/server/bigint';
import { sql } from '$lib/server/db';

/** Every start and finish of a stage in time order, with signal strengths. */
export async function fetchStageEventLog(stageId: number): Promise<StageTimingEvent[]> {
	const rows = await sql<Omit<StageTimingEvent, 'rssi_delta'>[]>`
		SELECT 'start' AS kind, se.id, se.ts_ms AS timestamp, d.name AS driver_name, d.tag,
		       NULL::integer AS rssi
		FROM start_events se
		JOIN drivers d ON d.id = se.driver_id
		WHERE se.stage_id = ${stageId}

		UNION ALL

		SELECT 'finish' AS kind, fe.id, fe.timestamp, d.name AS driver_name, fe.tag,
		       (
		         SELECT ge.rssi FROM gate_events ge
		         WHERE ge.tag = fe.tag AND ge.timestamp = fe.timestamp
		         ORDER BY ge.id LIMIT 1
		       ) AS rssi
		FROM finish_events fe
		LEFT JOIN drivers d ON d.tag = fe.tag
		WHERE fe.stage_id = ${stageId}

		ORDER BY timestamp, kind, id
	`;
	// The gate moves between stages, so the baseline is this stage's own finish reads.
	const stageMean = meanRssi(rows.map((row) => row.rssi));
	return rows.map((row) => ({
		...row,
		timestamp: Number(row.timestamp),
		rssi: toNumber(row.rssi),
		rssi_delta: rssiDelta(row.rssi, stageMean)
	}));
}
