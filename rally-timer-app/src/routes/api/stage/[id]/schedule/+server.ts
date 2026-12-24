import { json, type RequestEvent } from '@sveltejs/kit';

import { requestedStage } from '$lib/server/events/nestedResource';
import { fetchStageSchedule } from '$lib/server/rally/stageStarts';

/** Public, so that start displays without a login stay in sync. */
export async function GET(event: RequestEvent): Promise<Response> {
	const stage = await requestedStage(event);
	return json(await fetchStageSchedule(stage.id, stage.eventId));
}
