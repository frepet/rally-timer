import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireMutableStageEvent } from '$lib/server/events/eventContext';
import { assertEventSelection } from '$lib/server/events/eventSelection';
import { readBody } from '$lib/server/http/body';
import { replaceDnf } from '$lib/server/rally/dnfQueries';
import { fetchFixableDnf } from '$lib/server/rally/timingQueries';
import { fixDnfSchema } from '$lib/server/schemas/rally';
import { inTransaction } from '$lib/server/transaction';

/** Replaces a driver's DNF with an estimate of the time they would have set. */
export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { driver_tag, stage_id } = await readBody(event, fixDnfSchema);
	return json(
		await inTransaction(async (tx) => {
			const { id: eventId } = await requireMutableStageEvent(stage_id, tx);
			assertEventSelection(event.url, eventId);
			const dnf = await fetchFixableDnf(tx, eventId, stage_id, driver_tag);
			if (dnf === null) throw error(404, 'The driver has no DNF on this stage');
			const { finish_event_id, start_ms, estimated_ms } = dnf;
			if (estimated_ms === null) throw error(422, 'Not enough data to estimate time');
			const new_timestamp = start_ms + estimated_ms;
			await replaceDnf(tx, finish_event_id, new_timestamp);
			return { estimated_ms, new_timestamp };
		})
	);
}
