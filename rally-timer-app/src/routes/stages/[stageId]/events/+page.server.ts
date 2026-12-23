import type { RallyBundle } from '$lib/contracts/rally';
import { requireStageEvent } from '$lib/server/events/eventContext';
import { requireId } from '$lib/server/http/params';
import { fetchRallyBundle } from '$lib/server/rally/bundleQueries';

interface StageEventsPage {
	stageId: number;
	eventId: number;
	bundle: RallyBundle;
}

export async function load({ params }: { params: { stageId: string } }): Promise<StageEventsPage> {
	const stageId = requireId(params.stageId);
	const { id: eventId } = await requireStageEvent(stageId);
	return { stageId, eventId, bundle: await fetchRallyBundle(eventId) };
}
