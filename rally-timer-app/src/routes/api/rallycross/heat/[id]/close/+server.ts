import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requestedMutableHeat } from '$lib/server/events/nestedResource';
import { closeHeat } from '$lib/server/rallycross/heatLifecycle';
import { inTransaction } from '$lib/server/transaction';

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const closedAt = await inTransaction(async (tx) => {
		const heat = await requestedMutableHeat(event, tx);
		return closeHeat(tx, heat.eventId, heat.id);
	});
	return json({ closed_at: closedAt });
}
