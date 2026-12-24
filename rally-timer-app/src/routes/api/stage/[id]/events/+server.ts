import { json, type RequestEvent } from '@sveltejs/kit';

import { requestedStage } from '$lib/server/events/nestedResource';
import { fetchStageEventLog } from '$lib/server/rally/stageEventLog';

export async function GET(event: RequestEvent): Promise<Response> {
	const stage = await requestedStage(event);
	return json(await fetchStageEventLog(stage.id));
}
