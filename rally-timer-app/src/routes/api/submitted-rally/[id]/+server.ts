import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import {
	deleteSubmittedRally,
	fetchSubmittedRally,
	renameSubmittedRally
} from '$lib/server/championships/submittedRallyQueries';
import { readBody } from '$lib/server/http/body';
import { requireUuid } from '$lib/server/http/params';
import { submittedRallyUpdateSchema } from '$lib/server/schemas/championships';
import { inTransaction } from '$lib/server/transaction';

const NOT_FOUND = 'Submitted rally not found';

export async function GET({ params }: RequestEvent): Promise<Response> {
	const rally = await fetchSubmittedRally(requireUuid(params.id));
	if (!rally) throw error(404, NOT_FOUND);
	return json(rally);
}

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireUuid(event.params.id);
	const { name } = await readBody(event, submittedRallyUpdateSchema, 'Invalid name');
	const renamed = await inTransaction((tx) => renameSubmittedRally(tx, id, name));
	if (!renamed) throw error(404, NOT_FOUND);
	return json({ id, name });
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	if (!(await deleteSubmittedRally(requireUuid(event.params.id)))) throw error(404, NOT_FOUND);
	return new Response(null, { status: 204 });
}
