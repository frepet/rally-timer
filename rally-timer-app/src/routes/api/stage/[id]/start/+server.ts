import { json, type RequestEvent } from '@sveltejs/kit';

import { secondsToMs } from '$lib/domain/common/duration';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requestedMutableStage } from '$lib/server/events/nestedResource';
import { readBody } from '$lib/server/http/body';
import { scheduleNextClass } from '$lib/server/rally/stageStarts';
import { stageFlowChannel } from '$lib/server/realtime/channels';
import { stageStartSchema } from '$lib/server/schemas/rally';
import { inTransaction } from '$lib/server/transaction';

/** Schedules the starts of the next class. */
export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { gap_seconds, lead_in_seconds, whole_class } = await readBody(event, stageStartSchema);
	const { stageId, scheduled } = await inTransaction(async (tx) => {
		const stage = await requestedMutableStage(event, tx);
		const starts = await scheduleNextClass(tx, stage.id, stage.eventId, {
			startAtMs: Date.now() + secondsToMs(lead_in_seconds),
			gapMs: secondsToMs(gap_seconds),
			wholeClass: whole_class
		});
		return { stageId: stage.id, scheduled: starts };
	});
	if (scheduled.length === 0) return json({ scheduled });
	await stageFlowChannel.send({ stage_id: stageId, action: 'start' });
	return json({ scheduled }, { status: 201 });
}
