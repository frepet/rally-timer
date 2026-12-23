import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requestedMutableStage } from '$lib/server/events/nestedResource';
import { readBody } from '$lib/server/http/body';
import { deleteStage, renameStage } from '$lib/server/rally/stageQueries';
import { stageSchema } from '$lib/server/schemas/rally';
import { inTransaction } from '$lib/server/transaction';

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { name } = await readBody(event, stageSchema, 'Stage name required');
	return json(
		await inTransaction(async (tx) => {
			const stage = await requestedMutableStage(event, tx);
			return renameStage(tx, stage.id, name);
		})
	);
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	await inTransaction(async (tx) => {
		const stage = await requestedMutableStage(event, tx);
		await deleteStage(tx, stage.eventId, stage.id);
	});
	return new Response(null, { status: 204 });
}
