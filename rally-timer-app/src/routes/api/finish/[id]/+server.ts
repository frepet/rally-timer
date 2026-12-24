import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { readBody } from '$lib/server/http/body';
import { requireId } from '$lib/server/http/params';
import { renewDnfPlaceholderOfTag } from '$lib/server/rally/dnfQueries';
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
			const finish = await updateFinish(tx, id, update);
			// A DNF keeps the time an admin gives it.
			if (!finish.dnf) await renewDnfPlaceholderOfTag(tx, finish.stage_id, finish.tag);
			return finish;
		})
	);
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireId(event.params.id);
	await inTransaction(async (tx) => {
		await lockFinish(tx, id, event.url);
		const { stage_id, tag } = await deleteFinish(tx, id);
		await renewDnfPlaceholderOfTag(tx, stage_id, tag);
	});
	return new Response(null, { status: 204 });
}
