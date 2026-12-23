import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requestedMutableStage } from '$lib/server/events/nestedResource';
import { closeStage } from '$lib/server/rally/closeStage';
import { inTransaction } from '$lib/server/transaction';

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	return json(
		await inTransaction(async (tx) => {
			const stage = await requestedMutableStage(event, tx);
			return closeStage(tx, stage.eventId, stage.id);
		})
	);
}
