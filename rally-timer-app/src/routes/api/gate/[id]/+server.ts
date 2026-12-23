import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import type { Sql } from '$lib/server/db';
import { requireMutableStageEvent } from '$lib/server/events/eventContext';
import { assignGate, releaseFromCurrentEvent } from '$lib/server/gates/gateAssignments';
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
async function moveGate(tx: Sql, gateId: string, stageId: number | null): Promise<void> {
	if (stageId === null) return releaseFromCurrentEvent(tx, gateId);
	const { id: eventId } = await requireMutableStageEvent(stageId, tx);
	await assignGate(tx, gateId, eventId, stageId);
}

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireGateId(event);
	const { stage_id, name, status } = await readBody(event, gateUpdateSchema);
	if (stage_id !== undefined) await inTransaction((tx) => moveGate(tx, id, stage_id));
	if (name !== undefined) await renameGate(id, name);
	if (status !== undefined) await setGateStatus(id, status);
	return json({ id, updated: true });
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireGateId(event);
	await inTransaction((tx) => deleteGate(tx, id));
	return json({ deleted: true });
}
