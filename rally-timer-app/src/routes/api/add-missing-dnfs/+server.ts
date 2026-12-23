import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { addMissingDnfs } from '$lib/server/rally/dnfQueries';
import { inTransaction } from '$lib/server/transaction';

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	return json(
		await inTransaction(async (tx) => {
			const { id } = await requireMutableEvent(event.url, 'rally', tx);
			return addMissingDnfs(tx, id);
		})
	);
}
