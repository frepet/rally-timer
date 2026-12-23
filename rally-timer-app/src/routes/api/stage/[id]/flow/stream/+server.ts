import type { RequestEvent } from '@sveltejs/kit';

import type { StageFlowMessage } from '$lib/contracts/rally';
import { eventStream } from '$lib/server/http/eventStream';
import { requireId } from '$lib/server/http/params';
import { stageFlowChannel } from '$lib/server/realtime/channels';

/** Tells start displays when the schedule of the stage changes. */
export function GET({ params }: RequestEvent): Response {
	const stageId = requireId(params.id);
	return eventStream<StageFlowMessage>((send) =>
		stageFlowChannel.subscribe((message) => {
			if (message.stage_id === stageId) send(message);
		})
	);
}
