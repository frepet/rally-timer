import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { readBody } from '$lib/server/http/body';
import { requireId } from '$lib/server/http/params';
import { renewDnfPlaceholder } from '$lib/server/rally/dnfQueries';
import { deleteStart, lockStart, moveStart } from '$lib/server/rally/timingRecords';
import { startUpdateSchema } from '$lib/server/schemas/rally';
import { inTransaction } from '$lib/server/transaction';

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireId(event.params.id);
	const { timestamp } = await readBody(event, startUpdateSchema, 'timestamp (ms) required');
	return json(
		await inTransaction(async (tx) => {
			await lockStart(tx, id, event.url);
			const start = await moveStart(tx, id, timestamp);
			await renewDnfPlaceholder(tx, start);
			return start;
		})
	);
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireId(event.params.id);
	await inTransaction(async (tx) => {
		await lockStart(tx, id, event.url);
		await renewDnfPlaceholder(tx, await deleteStart(tx, id));
	});
	return new Response(null, { status: 204 });
}
