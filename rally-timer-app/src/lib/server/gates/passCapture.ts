import { assignmentAt, type GateAssignment } from '$lib/domain/gates/gateAssignment';
import type { Sql } from '$lib/server/db';
import { lockEvent } from '$lib/server/events/eventContext';

import { type AssignmentRow, lockGate, toAssignment } from './gateAssignments';

export type RawPass = { id: number; gate_id: string; tag: string; timestamp_ms: number };

/** The assignments that cover the time of the pass, latest first. */
async function assignmentsAt(
	tx: Sql,
	gateId: string,
	timestamp: number
): Promise<GateAssignment[]> {
	const rows = await tx<AssignmentRow[]>`
		SELECT event_id, stage_id, assigned_at, released_at FROM gate_assignments
		WHERE gate_id = ${gateId} AND assigned_at <= ${timestamp}
		  AND (released_at IS NULL OR released_at > ${timestamp})
		ORDER BY assigned_at DESC
	`;
	return rows.map(toAssignment);
}

/**
 * Hands a stored pass to the event that held the gate at the time, and in a
 * rally records it as a stage finish. Returns whether a finish was added.
 */
export async function captureGatePass(tx: Sql, pass: RawPass): Promise<boolean> {
	const { gate_id, timestamp_ms, tag } = pass;
	const fetchAssignment = async (): Promise<GateAssignment | null> =>
		assignmentAt(await assignmentsAt(tx, gate_id, timestamp_ms), timestamp_ms);
	const expected = await fetchAssignment();
	if (!expected) return false;

	const event = await lockEvent(expected.event_id, tx);
	await lockGate(tx, gate_id);
	// The gate may have been released or moved on before the locks were taken.
	const assignment = await fetchAssignment();
	if (assignment?.event_id !== event.id) return false;
	// Raw gate data is retained, but late uploads must not mutate a locked event.
	if (event.is_locked) return false;

	await tx`
		INSERT INTO gate_event_events (event_id, gate_event_id) VALUES (${event.id}, ${pass.id})
		ON CONFLICT DO NOTHING
	`;
	if (assignment.stage_id === null) return false;
	await tx`
		INSERT INTO finish_events (stage_id, timestamp, tag)
		VALUES (${assignment.stage_id}, ${timestamp_ms}, ${tag})
		ON CONFLICT DO NOTHING
	`;
	return true;
}
