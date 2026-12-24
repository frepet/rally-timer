import type { Sql } from '$lib/server/db';
import { lockEvent } from '$lib/server/events/eventContext';

import { openAssignment } from './gateAssignments';
import { disconnectGate } from './gateDisconnect';

/**
 * Takes the gate from whatever holds it, for the event to assign afterwards in
 * the same transaction: if that is refused, the gate stays where it was. Call
 * it before the event is locked in any other way.
 */
export async function releaseForMove(tx: Sql, gateId: string, eventId: number): Promise<void> {
	const current = await openAssignment(tx, gateId);
	if (!current) return;
	// In the order of their ids, so that two moves at once never wait for each other.
	const eventIds = [...new Set([current.event_id, eventId])].sort((a, b) => a - b);
	for (const id of eventIds) await lockEvent(id, tx);
	await disconnectGate(tx, gateId);
}
