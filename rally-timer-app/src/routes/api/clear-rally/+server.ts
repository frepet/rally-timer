import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { clearRally } from '$lib/server/rally/stageQueries';
import { inTransaction } from '$lib/server/transaction';

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	await inTransaction(async (tx) => {
		const { id } = await requireMutableEvent(event.url, 'rally', tx);
		await clearRally(tx, id);
	});
	return json({ cleared: true });
}
