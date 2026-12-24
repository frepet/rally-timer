import { json, type RequestEvent } from '@sveltejs/kit';

import type { RelayState } from '$lib/contracts/relay';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireEvent } from '$lib/server/events/eventContext';
import { lockEventForSettings } from '$lib/server/gates/gateMove';
import { fetchGateName } from '$lib/server/gates/gateQueries';
import { readBody } from '$lib/server/http/body';
import { fetchRelayRace, updateRelayConfig } from '$lib/server/relay/relayQueries';
import { relayConfigSchema } from '$lib/server/schemas/relay';
import { inTransaction } from '$lib/server/transaction';

export async function GET({ url }: RequestEvent): Promise<Response> {
	const { id } = await requireEvent(url, 'relay');
	const { config, teams, race } = await fetchRelayRace(id);
	const state: RelayState = {
		...config,
		gate_name: await fetchGateName(config.gate_id),
		teams,
		race
	};
	return json(state);
}

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const settings = await readBody(event, relayConfigSchema);
	return json(
		await inTransaction(async (tx) => {
			const { id } = await lockEventForSettings(tx, event.url, 'relay', settings);
			return updateRelayConfig(tx, id, settings);
		})
	);
}
