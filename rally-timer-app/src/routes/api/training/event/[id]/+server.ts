import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { requireId } from '$lib/server/http/params';
import { removeTrainingPass } from '$lib/server/training/trainingQueries';
import { inTransaction } from '$lib/server/transaction';

/** Removes the lap that ends with this gate pass. */
export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const passId = requireId(event.params.id);
	await inTransaction(async (tx) => {
		const { id } = await requireMutableEvent(event.url, 'training', tx);
		if (!(await removeTrainingPass(tx, id, passId))) throw error(404, 'Pass not found');
	});
	return json({ deleted: true });
}
