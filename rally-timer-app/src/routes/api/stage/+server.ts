import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireEvent, requireMutableEvent } from '$lib/server/events/eventContext';
import { readBody } from '$lib/server/http/body';
import { createStage, listStages } from '$lib/server/rally/stageQueries';
import { stageSchema } from '$lib/server/schemas/rally';
import { inTransaction } from '$lib/server/transaction';

export async function GET({ url }: RequestEvent): Promise<Response> {
	const { id } = await requireEvent(url, 'rally');
	return json(await listStages(id));
}

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { name } = await readBody(event, stageSchema, 'Stage name required');
	const stage = await inTransaction(async (tx) => {
		const { id } = await requireMutableEvent(event.url, 'rally', tx);
		return createStage(tx, id, name);
	});
	return json(stage, { status: 201 });
}
