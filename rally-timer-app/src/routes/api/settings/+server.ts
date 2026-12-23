import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { getEvent } from '$lib/server/events/eventContext';
import { readBody } from '$lib/server/http/body';
import { settingsSchema } from '$lib/server/schemas/site';
import { fetchPinnedEventId, setPinnedEventId } from '$lib/server/settings/settingsQueries';

export async function GET(): Promise<Response> {
	return json({ pinned_event_id: await fetchPinnedEventId() });
}

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { pinned_event_id } = await readBody(event, settingsSchema, 'Invalid homepage event');
	if (pinned_event_id !== null) await getEvent(pinned_event_id);
	await setPinnedEventId(pinned_event_id);
	return json({ pinned_event_id });
}
