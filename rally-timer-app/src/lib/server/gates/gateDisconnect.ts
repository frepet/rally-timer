import type { Sql } from '$lib/server/db';
import { lockMutableEvent } from '$lib/server/events/eventContext';
import { requireGateChangeAllowed } from '$lib/server/rallycross/configQueries';

import { openAssignment, releaseGate } from './gateAssignments';

/** Disconnects the gate from whatever event it serves, unless a heat there needs it. */
export async function disconnectGate(tx: Sql, gateId: string): Promise<void> {
	const current = await openAssignment(tx, gateId);
	if (!current) return;
	const event = await lockMutableEvent(current.event_id, tx);
	if (event.type === 'rallycross') await requireGateChangeAllowed(tx, event.id);
	await releaseGate(tx, gateId, event.id);
}
