import { error } from '@sveltejs/kit';

import { sameMembers } from '$lib/domain/common/lists';
import { type GateAssignment, gateAssignmentError } from '$lib/domain/gates/gateAssignment';
import { toNumber } from '$lib/server/bigint';
import type { Sql } from '$lib/server/db';
import { lockMutableEvent } from '$lib/server/events/eventContext';

// A gate serves one event (and in a rally one stage) at a time. Assignments are
// kept as history, so a pass uploaded late still finds the event it belonged to.
//
// Lock order everywhere: the event row, then the gate row.

/** Holds the gate until the transaction ends; it can still be referenced by new passes. */
export async function lockGate(tx: Sql, gateId: string): Promise<{ id: string } | undefined> {
	const [gate] = await tx<{ id: string }[]>`
		SELECT id FROM gates WHERE id = ${gateId} FOR NO KEY UPDATE
	`;
	return gate;
}

export type AssignmentRow = Omit<GateAssignment, 'assigned_at' | 'released_at'> & {
	assigned_at: string;
	released_at: string | null;
};

export function toAssignment(row: AssignmentRow): GateAssignment {
	return {
		...row,
		assigned_at: Number(row.assigned_at),
		released_at: toNumber(row.released_at)
	};
}

/** What the gate is connected to right now. */
export async function openAssignment(tx: Sql, gateId: string): Promise<GateAssignment | null> {
	const [current] = await tx<AssignmentRow[]>`
		SELECT event_id, stage_id, assigned_at, released_at FROM gate_assignments
		WHERE gate_id = ${gateId} AND released_at IS NULL
	`;
	return current ? toAssignment(current) : null;
}

/** Whether any gate is connected to the event right now. */
export async function hasAssignedGate(tx: Sql, eventId: number): Promise<boolean> {
	const open = await tx`
		SELECT id FROM gate_assignments WHERE event_id = ${eventId} AND released_at IS NULL LIMIT 1
	`;
	return open.length > 0;
}

export async function assignGate(
	tx: Sql,
	gateId: string,
	eventId: number,
	stageId: number | null = null
): Promise<void> {
	await lockMutableEvent(eventId, tx);
	if (!(await lockGate(tx, gateId))) throw error(404, 'Gate not found');

	const current = await openAssignment(tx, gateId);
	const reason = gateAssignmentError(current, eventId, stageId);
	if (reason) throw error(409, reason);
	if (current) return;

	if (stageId !== null) {
		const [stage] = await tx`
			SELECT id FROM stages WHERE id = ${stageId} AND event_id = ${eventId} AND NOT is_closed
		`;
		if (!stage) throw error(409, 'Stage is closed or belongs to another event');
	}
	await tx`
		INSERT INTO gate_assignments (gate_id, event_id, stage_id, assigned_at)
		VALUES (${gateId}, ${eventId}, ${stageId}, ${Date.now()})
	`;
	await tx`UPDATE gates SET stage_id = ${stageId} WHERE id = ${gateId}`;
}

export async function releaseGate(tx: Sql, gateId: string, eventId: number): Promise<void> {
	await lockMutableEvent(eventId, tx);
	await lockGate(tx, gateId);
	const current = await openAssignment(tx, gateId);
	if (current && current.event_id !== eventId) throw error(409, 'Gate belongs to another event');

	await tx`
		UPDATE gate_assignments SET released_at = ${Date.now()}
		WHERE gate_id = ${gateId} AND event_id = ${eventId} AND released_at IS NULL
	`;
	await tx`UPDATE gates SET stage_id = NULL WHERE id = ${gateId}`;
	await tx`UPDATE rallycross SET gate_id = NULL WHERE gate_id = ${gateId} AND event_id = ${eventId}`;
	await tx`UPDATE training SET gate_id = NULL WHERE gate_id = ${gateId} AND event_id = ${eventId}`;
	await tx`UPDATE relay SET gate_id = NULL WHERE gate_id = ${gateId} AND event_id = ${eventId}`;
}

async function fetchEventGateIds(tx: Sql, eventId: number): Promise<string[]> {
	const rows = await tx<{ gate_id: string }[]>`
		SELECT gate_id FROM gate_assignments
		WHERE event_id = ${eventId} AND released_at IS NULL
		ORDER BY gate_id
	`;
	return rows.map((row) => row.gate_id);
}

export async function releaseEventGates(tx: Sql, eventId: number): Promise<void> {
	for (const gateId of await fetchEventGateIds(tx, eventId)) await releaseGate(tx, gateId, eventId);
}

/**
 * Makes `gateId` the event's only gate; null leaves it without one. A gate the
 * event already has keeps its assignment.
 */
export async function replaceEventGate(
	tx: Sql,
	eventId: number,
	gateId: string | null
): Promise<void> {
	const wanted = gateId === null ? [] : [gateId];
	if (sameMembers(await fetchEventGateIds(tx, eventId), wanted)) return;
	await releaseEventGates(tx, eventId);
	if (gateId !== null) await assignGate(tx, gateId, eventId);
}
