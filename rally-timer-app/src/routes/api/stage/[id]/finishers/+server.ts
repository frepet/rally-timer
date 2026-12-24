import { json, type RequestEvent } from '@sveltejs/kit';

import { requestedStage } from '$lib/server/events/nestedResource';
import { fetchStageFinishers } from '$lib/server/rally/timingQueries';

export async function GET(event: RequestEvent): Promise<Response> {
	const stage = await requestedStage(event);
	return json(await fetchStageFinishers(stage.eventId, stage.id));
}
