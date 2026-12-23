import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { readBody } from '$lib/server/http/body';
import { requireId } from '$lib/server/http/params';
import { deleteFinish, lockFinish, updateFinish } from '$lib/server/rally/timingRecords';
import { finishUpdateSchema } from '$lib/server/schemas/rally';
import { inTransaction } from '$lib/server/transaction';

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireId(event.params.id);
	const update = await readBody(event, finishUpdateSchema);
	return json(
		await inTransaction(async (tx) => {
			await lockFinish(tx, id, event.url);
			return updateFinish(tx, id, update);
		})
	);
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireId(event.params.id);
	const count = await inTransaction(async (tx) => {
		await lockFinish(tx, id, event.url);
		return deleteFinish(tx, id);
	});
	return json({ count });
}
