import { error, json, type RequestEvent } from '@sveltejs/kit';

import { relayTeamDeleteError } from '$lib/domain/relay/adminRules';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { readBody } from '$lib/server/http/body';
import { requireId } from '$lib/server/http/params';
import { fetchRelayConfig } from '$lib/server/relay/relayQueries';
import {
	countTeamMembers,
	deleteRelayTeam,
	lockRelayTeam,
	updateRelayTeam
} from '$lib/server/relay/teamQueries';
import { relayTeamUpdateSchema } from '$lib/server/schemas/relay';
import { inTransaction } from '$lib/server/transaction';

const INVALID_ID = 'Invalid team id';

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const teamId = requireId(event.params.id, INVALID_ID);
	const update = await readBody(event, relayTeamUpdateSchema, 'Invalid team update');
	await inTransaction(async (tx) => {
		const { id: eventId } = await requireMutableEvent(event.url, 'relay', tx);
		await lockRelayTeam(tx, eventId, teamId);
		await updateRelayTeam(tx, teamId, update);
	});
	return json({ updated: true });
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const teamId = requireId(event.params.id, INVALID_ID);
	await inTransaction(async (tx) => {
		const { id: eventId } = await requireMutableEvent(event.url, 'relay', tx);
		await lockRelayTeam(tx, eventId, teamId);
		const config = await fetchRelayConfig(eventId, tx);
		const reason = relayTeamDeleteError(config, await countTeamMembers(tx, teamId));
		if (reason) throw error(409, reason);
		await deleteRelayTeam(tx, teamId);
	});
	return new Response(null, { status: 204 });
}
