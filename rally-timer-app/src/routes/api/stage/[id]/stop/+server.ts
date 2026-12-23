import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requestedMutableStage } from '$lib/server/events/nestedResource';
import { cancelUpcomingStarts } from '$lib/server/rally/stageStarts';
import { stageFlowChannel } from '$lib/server/realtime/channels';
import { inTransaction } from '$lib/server/transaction';

/** Stops the ongoing start sequence. */
export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { stageId, removed } = await inTransaction(async (tx) => {
		const stage = await requestedMutableStage(event, tx);
		return { stageId: stage.id, removed: await cancelUpcomingStarts(tx, stage.id) };
	});
	await stageFlowChannel.send({ stage_id: stageId, action: 'stop' });
	return json({ removed });
}
