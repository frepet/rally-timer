import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { createEvent, listEvents } from '$lib/server/events/eventQueries';
import { readBody } from '$lib/server/http/body';
import { eventCreateSchema } from '$lib/server/schemas/events';
import { inTransaction } from '$lib/server/transaction';

export async function GET(): Promise<Response> {
	return json({ events: await listEvents() });
}

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { name, type } = await readBody(
		event,
		eventCreateSchema,
		'Provide an event name and valid type'
	);
	return json(await inTransaction((tx) => createEvent(tx, name, type)), { status: 201 });
}
