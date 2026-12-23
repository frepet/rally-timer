import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { readBody } from '$lib/server/http/body';
import { createRelayTeam } from '$lib/server/relay/teamQueries';
import { relayTeamSchema } from '$lib/server/schemas/relay';
import { inTransaction } from '$lib/server/transaction';

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const team = await readBody(event, relayTeamSchema, 'Provide a team name and colour');
	const id = await inTransaction(async (tx) => {
		const { id: eventId } = await requireMutableEvent(event.url, 'relay', tx);
		return createRelayTeam(tx, eventId, team);
	});
	return json({ id }, { status: 201 });
}
