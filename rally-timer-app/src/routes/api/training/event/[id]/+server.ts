import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { sql } from '$lib/server/db';
import { requireEvent } from '$lib/server/events/eventContext';
import { idParam } from '$lib/server/schemas';

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const appEvent = await requireEvent(event.url, 'training');

	const parsed = idParam.safeParse(event.params.id);
	if (!parsed.success) throw error(400, 'Invalid id');
	const id = parsed.data;

	const [row] = await sql<{ id: number }[]>`
		DELETE FROM gate_event_events WHERE gate_event_id = ${id} AND event_id = ${appEvent.id} RETURNING gate_event_id AS id
	`;
	if (!row) throw error(404, 'Event not found');

	return json({ deleted: true });
}
