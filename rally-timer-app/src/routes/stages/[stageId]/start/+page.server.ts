import { requireStageEvent } from '$lib/server/events/eventContext';
import { requireId } from '$lib/server/http/params';

export async function load({
	params
}: {
	params: { stageId: string };
}): Promise<{ eventId: number }> {
	const { id: eventId } = await requireStageEvent(requireId(params.stageId));
	return { eventId };
}
