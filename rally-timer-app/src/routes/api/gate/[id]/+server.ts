import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import type { Sql } from '$lib/server/db';
import { requireMutableStageEvent, stageEventId } from '$lib/server/events/eventContext';
import { assignGate, lockGate } from '$lib/server/gates/gateAssignments';
import { disconnectGate } from '$lib/server/gates/gateDisconnect';
import { releaseForMove } from '$lib/server/gates/gateMove';
import { deleteGate, renameGate, setGateStatus } from '$lib/server/gates/gateQueries';
import { readBody } from '$lib/server/http/body';
import { gateUpdateSchema } from '$lib/server/schemas/gates';
import { inTransaction } from '$lib/server/transaction';

/** Older gates register here instead of on the collection. */
export { POST } from '../+server';

function requireGateId({ params }: RequestEvent): string {
	if (!params.id) throw error(400, 'Missing gate id');
	return params.id;
}

/** Connects the gate to a stage; null disconnects it from whatever it serves. */
async function assignStage(
	tx: Sql,
	gateId: string,
	stageId: number | null,
	move: boolean
): Promise<void> {
	if (stageId === null) return disconnectGate(tx, gateId);
	if (move) await releaseForMove(tx, gateId, await stageEventId(stageId, tx));
	const { id: eventId } = await requireMutableStageEvent(stageId, tx);
	await assignGate(tx, gateId, eventId, stageId);
}

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireGateId(event);
	const { stage_id, move_gate = false, name, status } = await readBody(event, gateUpdateSchema);
	await inTransaction(async (tx) => {
		// Takes the event lock before the gate's, so it has to come first.
		if (stage_id !== undefined) await assignStage(tx, id, stage_id, move_gate);
		if (!(await lockGate(tx, id))) throw error(404, 'Gate not found');
		if (name !== undefined) await renameGate(tx, id, name);
		if (status !== undefined) await setGateStatus(tx, id, status);
	});
	return json({ id, updated: true });
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireGateId(event);
	await inTransaction((tx) => deleteGate(tx, id));
	return json({ deleted: true });
}
