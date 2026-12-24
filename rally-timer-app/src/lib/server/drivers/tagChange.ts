import type { Sql } from '$lib/server/db';
import { lockEvent } from '$lib/server/events/eventContext';
import { renewDnfPlaceholder } from '$lib/server/rally/dnfQueries';

type ClosedStage = { id: number; event_id: number };

// Passes and finishes know the tag that was read, not the driver. So a new tag
// loses the driver what they have driven, unless it is moved along.

/** The closed stages the driver started on, in events that can still change; those events are locked. */
async function lockClosedStages(tx: Sql, driverId: number): Promise<ClosedStage[]> {
	const stages = await tx<ClosedStage[]>`
		SELECT s.id, s.event_id FROM stages s
		WHERE s.is_closed AND s.id IN (SELECT stage_id FROM start_events WHERE driver_id = ${driverId})
		ORDER BY s.event_id, s.id
	`;
	const open = new Set<number>();
	for (const eventId of new Set(stages.map((stage) => stage.event_id)))
		if (!(await lockEvent(eventId, tx)).is_locked) open.add(eventId);
	return stages.filter((stage) => open.has(stage.event_id));
}

async function movePasses(tx: Sql, from: string, to: string): Promise<void> {
	await tx`UPDATE finish_events SET tag = ${to} WHERE tag = ${from}`;
	// The same gate can have read both tags at once, and then has the pass already.
	await tx`
		UPDATE gate_events ge SET tag = ${to}
		WHERE ge.tag = ${from} AND NOT EXISTS (
			SELECT 1 FROM gate_events known
			WHERE known.tag = ${to} AND known.gate_id = ge.gate_id AND known.timestamp = ge.timestamp
		)
	`;
}

/**
 * Runs `saveTag`, which gives the driver the tag `to`, and settles what was
 * recorded with their old one. With `keepTimes` it follows the driver, for a car
 * that got a new tag. Without it stays behind, for a tag that was entered wrong.
 */
export async function changeTag<T>(
	tx: Sql,
	driverId: number,
	{ from, to, keepTimes }: { from: string; to: string; keepTimes: boolean },
	saveTag: () => Promise<T>
): Promise<T> {
	const stages = await lockClosedStages(tx, driverId);
	const saved = await saveTag();
	// A DNF belongs to the driver, not to a tag that was read. One left on the new tag is nobody's.
	await tx`DELETE FROM finish_events WHERE dnf AND tag = ${to}`;
	await tx`UPDATE finish_events SET tag = ${to} WHERE dnf AND tag = ${from}`;
	if (keepTimes) await movePasses(tx, from, to);
	for (const stage of stages) await renewDnfPlaceholder(tx, stage.id, driverId);
	return saved;
}
