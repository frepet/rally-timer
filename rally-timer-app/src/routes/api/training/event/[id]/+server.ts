import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireEvent } from '$lib/server/events/eventContext';
import { requireId } from '$lib/server/http/params';
import { removeTrainingPass } from '$lib/server/training/trainingQueries';

/** Removes the lap that ends with this gate pass. */
export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { id: eventId } = await requireEvent(event.url, 'training');
	if (!(await removeTrainingPass(eventId, requireId(event.params.id))))
		throw error(404, 'Event not found');
	return json({ deleted: true });
}
