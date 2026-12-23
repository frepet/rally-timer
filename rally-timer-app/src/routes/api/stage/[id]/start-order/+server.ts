import { assertEventSelection } from '$lib/server/events/eventSelection';
import { requireStageEvent } from '$lib/server/events/eventContext';
import { json, error } from '@sveltejs/kit';
import type { RequestEvent } from './$types';
import { loadStartOrder } from '$lib/server/rally/startOrderQuery';

export async function GET(event: RequestEvent): Promise<Response> {
	const appEvent = await requireStageEvent(Number(event.params.id));
	assertEventSelection(event.url, appEvent.id);
	const id = Number(event.params.id);
	if (!Number.isInteger(id) || id <= 0) throw error(400, 'Invalid id');

	return json(await loadStartOrder(id));
}
