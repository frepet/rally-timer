import { json, type RequestEvent } from '@sveltejs/kit';

import { requestedStage } from '$lib/server/events/nestedResource';
import { fetchStartOrder } from '$lib/server/rally/stageStarts';

export async function GET(event: RequestEvent): Promise<Response> {
	const stage = await requestedStage(event);
	return json(await fetchStartOrder(stage.id, stage.eventId));
}
