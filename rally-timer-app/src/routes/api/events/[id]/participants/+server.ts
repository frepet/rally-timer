import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { getEvent, lockMutableEvent } from '$lib/server/events/eventContext';
import { listEventDrivers, setParticipants } from '$lib/server/events/participantQueries';
import { readBody } from '$lib/server/http/body';
import { requireId } from '$lib/server/http/params';
import { participantsSchema } from '$lib/server/schemas/events';
import { inTransaction } from '$lib/server/transaction';

export async function GET({ params }: RequestEvent): Promise<Response> {
	const event = await getEvent(requireId(params.id));
	return json({ drivers: await listEventDrivers(event.id) });
}

/** Replaces the whole list, for scripts. Pages change one driver at a time, see `[driverId]`. */
export async function PUT(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireId(event.params.id);
	const { driver_ids } = await readBody(event, participantsSchema, 'Invalid participants');
	await inTransaction(async (tx) => {
		await lockMutableEvent(id, tx);
		await setParticipants(tx, id, driver_ids);
	});
	return json({ ok: true });
}
