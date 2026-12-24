import { error, json, type RequestEvent } from '@sveltejs/kit';

import { relayResetError, relayStartError } from '$lib/domain/relay/adminRules';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { fetchRelayConfig, setRelayTimes } from '$lib/server/relay/relayQueries';
import { fetchRelayTeams } from '$lib/server/relay/teamQueries';
import { inTransaction } from '$lib/server/transaction';

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const now = Date.now();
	await inTransaction(async (tx) => {
		const { id } = await requireMutableEvent(event.url, 'relay', tx);
		const config = await fetchRelayConfig(id, tx);
		const teams = await fetchRelayTeams(id, tx);
		const reason = relayStartError(
			config,
			teams.map((team) => team.members.length)
		);
		if (reason) throw error(409, reason);
		await setRelayTimes(tx, id, { started_at: now, closed_at: null });
	});
	return json({ started_at: now });
}

/** Reset the race to not started. Captured passes are kept, but only those after the next start count. */
export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	await inTransaction(async (tx) => {
		const { id } = await requireMutableEvent(event.url, 'relay', tx);
		const reason = relayResetError(await fetchRelayConfig(id, tx));
		if (reason) throw error(409, reason);
		await setRelayTimes(tx, id, { started_at: null, closed_at: null });
	});
	return json({ reset: true });
}
