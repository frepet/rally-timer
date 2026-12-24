import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requestedMutableHeat } from '$lib/server/events/nestedResource';
import { readBody } from '$lib/server/http/body';
import { closeHeatByHand } from '$lib/server/rallycross/heatLifecycle';
import { heatManualCloseSchema } from '$lib/server/schemas/rallycross';
import { inTransaction } from '$lib/server/transaction';

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { finish_order } = await readBody(event, heatManualCloseSchema);
	const closedAt = await inTransaction(async (tx) => {
		const heat = await requestedMutableHeat(event, tx);
		return closeHeatByHand(tx, heat.eventId, heat.id, finish_order);
	});
	return json({ closed_at: closedAt });
}
