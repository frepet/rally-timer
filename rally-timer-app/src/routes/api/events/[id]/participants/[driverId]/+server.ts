import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import type { Sql } from '$lib/server/db';
import { lockMutableEvent } from '$lib/server/events/eventContext';
import { addParticipants, removeParticipant } from '$lib/server/events/participantQueries';
import { requireId } from '$lib/server/http/params';
import { inTransaction } from '$lib/server/transaction';

async function change(
	event: RequestEvent,
	apply: (tx: Sql, eventId: number, driverId: number) => Promise<void>
): Promise<Response> {
	await throwIfNotAdmin(event);
	const eventId = requireId(event.params.id);
	const driverId = requireId(event.params.driverId);
	await inTransaction(async (tx) => {
		await lockMutableEvent(eventId, tx);
		await apply(tx, eventId, driverId);
	});
	return json({ ok: true });
}

export const PUT = (event: RequestEvent): Promise<Response> =>
	change(event, (tx, eventId, driverId) => addParticipants(tx, eventId, [driverId]));

export const DELETE = (event: RequestEvent): Promise<Response> => change(event, removeParticipant);
