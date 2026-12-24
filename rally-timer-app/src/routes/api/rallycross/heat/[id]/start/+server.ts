import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requestedMutableHeat } from '$lib/server/events/nestedResource';
import { startHeat } from '$lib/server/rallycross/heatLifecycle';
import { inTransaction } from '$lib/server/transaction';

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const startedAt = await inTransaction(async (tx) => {
		const heat = await requestedMutableHeat(event, tx);
		return startHeat(tx, heat.eventId, heat.id);
	});
	return json({ started_at: startedAt });
}
