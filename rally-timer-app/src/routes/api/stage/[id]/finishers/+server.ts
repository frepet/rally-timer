import { json, type RequestEvent } from '@sveltejs/kit';

import { requestedStage } from '$lib/server/events/nestedResource';
import { listStageFinishers } from '$lib/server/rally/stageQueries';

export async function GET(event: RequestEvent): Promise<Response> {
	const stage = await requestedStage(event);
	return json(await listStageFinishers(stage.id));
}
