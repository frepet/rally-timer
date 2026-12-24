import type { TrainingConfig } from '$lib/contracts/training';
import type { TrainingDriverInput } from '$lib/domain/training/training';
import { toNumber } from '$lib/server/bigint';
import { sql, type Sql } from '$lib/server/db';
import { replaceEventGate } from '$lib/server/gates/gateAssignments';

export async function fetchTrainingConfig(eventId: number, tx: Sql = sql): Promise<TrainingConfig> {
	const [row] = await tx<TrainingConfig[]>`
		SELECT gate_id, cooldown_ms, started_at FROM training WHERE event_id = ${eventId}
	`;
	if (!row) throw new Error(`Training settings missing for event ${eventId}`);
	return { ...row, started_at: toNumber(row.started_at) };
}

export type TrainingConfigUpdate = Partial<Omit<TrainingConfig, 'started_at'>>;

/** Changes the given settings; choosing a gate starts the first session. */
export async function updateTrainingConfig(
	tx: Sql,
	eventId: number,
	{ gate_id, cooldown_ms }: TrainingConfigUpdate
): Promise<void> {
	if (gate_id !== undefined) {
		await replaceEventGate(tx, eventId, gate_id);
		await tx`
			UPDATE training SET gate_id = ${gate_id}, started_at = COALESCE(started_at, ${Date.now()})
			WHERE event_id = ${eventId}
		`;
	}
	if (cooldown_ms !== undefined)
		await tx`UPDATE training SET cooldown_ms = ${cooldown_ms} WHERE event_id = ${eventId}`;
}

/** Starts a new session: earlier passes are kept but no longer shown. */
export async function restartTraining(tx: Sql, eventId: number): Promise<number> {
	const now = Date.now();
	await tx`UPDATE training SET started_at = ${now} WHERE event_id = ${eventId}`;
	return now;
}

/**
 * Every known driver's passes in the current session. Training is open to
 * everyone, so participation in the event does not matter; passes of unknown
 * tags are skipped.
 */
export async function fetchTrainingDriverInputs(
	{ started_at }: Pick<TrainingConfig, 'started_at'>,
	eventId: number,
	tx: Sql = sql
): Promise<TrainingDriverInput[]> {
	if (started_at === null) return [];
	type PassRow = Omit<TrainingDriverInput, 'passes'> & {
		gate_event_id: number;
		timestamp: number;
		rssi: number | null;
	};
	const rows = await tx<PassRow[]>`
		SELECT ge.id AS gate_event_id, ge.timestamp, ge.tag, ge.rssi,
		       d.id AS driver_id, d.name AS driver_name, d.class_id, c.name AS class_name
		FROM gate_events ge
		JOIN gate_event_events gee ON gee.gate_event_id = ge.id
		JOIN drivers d ON d.tag = ge.tag
		LEFT JOIN classes c ON c.id = d.class_id
		WHERE gee.event_id = ${eventId} AND ge.timestamp >= ${started_at}
		ORDER BY ge.timestamp
	`;
	return [...Map.groupBy(rows, (row) => row.driver_id).values()].map((own) => {
		const { driver_id, driver_name, class_id, class_name, tag } = own[0];
		return {
			driver_id,
			driver_name,
			class_id,
			class_name,
			tag,
			passes: own.map(({ gate_event_id, timestamp, rssi }) => ({
				gate_event_id,
				timestamp: Number(timestamp),
				rssi
			}))
		};
	});
}

/** Takes one pass out of the event; the raw gate data is kept. False when it was not there. */
export async function removeTrainingPass(
	tx: Sql,
	eventId: number,
	gateEventId: number
): Promise<boolean> {
	const removed = await tx`
		DELETE FROM gate_event_events WHERE gate_event_id = ${gateEventId} AND event_id = ${eventId}
	`;
	return removed.count > 0;
}
