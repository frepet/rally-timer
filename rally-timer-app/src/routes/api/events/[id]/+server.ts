import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { getEvent } from '$lib/server/events/eventContext';
import { deleteEvent, updateEvent } from '$lib/server/events/eventQueries';
import { listParticipantIds } from '$lib/server/events/participantQueries';
import { readBody } from '$lib/server/http/body';
import { requireId } from '$lib/server/http/params';
import { eventUpdateSchema } from '$lib/server/schemas/events';
import { inTransaction } from '$lib/server/transaction';

export async function GET({ params }: RequestEvent): Promise<Response> {
	const event = await getEvent(requireId(params.id));
	return json({ event, participants: await listParticipantIds(event.id) });
}

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireId(event.params.id);
	const update = await readBody(event, eventUpdateSchema, 'Invalid event update');
	return json(await inTransaction((tx) => updateEvent(tx, id, update)));
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireId(event.params.id);
	await inTransaction((tx) => deleteEvent(tx, id));
	return new Response(null, { status: 204 });
}
