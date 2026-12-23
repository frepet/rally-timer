import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { areParticipants } from '$lib/server/events/participantQueries';
import { readBody } from '$lib/server/http/body';
import { setDriverTeam } from '$lib/server/relay/teamQueries';
import { relayMemberSchema } from '$lib/server/schemas/relay';
import { inTransaction } from '$lib/server/transaction';

/**
 * Place a driver in a team, move them, or (team_id null) take them out. Allowed
 * mid-race: results are recomputed from the raw passes, so a fix applies to
 * every lap the driver has driven.
 */
export async function PUT(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { driver_id, team_id } = await readBody(event, relayMemberSchema, 'Invalid team member');
	await inTransaction(async (tx) => {
		const { id } = await requireMutableEvent(event.url, 'relay', tx);
		if (!(await areParticipants(tx, id, [driver_id])))
			throw error(400, 'Driver is not active in this event');
		await setDriverTeam(tx, id, driver_id, team_id);
	});
	return json({ driver_id, team_id });
}
