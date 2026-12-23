import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireMutableStageEvent } from '$lib/server/events/eventContext';
import { assertEventSelection } from '$lib/server/events/eventSelection';
import { areParticipants } from '$lib/server/events/participantQueries';
import { readBody } from '$lib/server/http/body';
import { insertStarts } from '$lib/server/rally/timingRecords';
import { startCreateSchema } from '$lib/server/schemas/rally';
import { inTransaction } from '$lib/server/transaction';

/**
 * Adds a single start by hand. The start page schedules whole classes through
 * `POST /api/stage/[id]/start` instead.
 */
export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { stage_id, driver_id, ts_ms = Date.now() } = await readBody(event, startCreateSchema);
	const [start] = await inTransaction(async (tx) => {
		const { id: eventId } = await requireMutableStageEvent(stage_id, tx);
		assertEventSelection(event.url, eventId);
		if (!(await areParticipants(tx, eventId, [driver_id])))
			throw error(400, 'Driver is not an event participant');
		return insertStarts(tx, [{ stage_id, driver_id, ts_ms }]);
	});
	return json(start, { status: 201 });
}
