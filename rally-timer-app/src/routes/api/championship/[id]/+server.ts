import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import {
	deleteChampionship,
	fetchChampionship,
	renameChampionship
} from '$lib/server/championships/championshipQueries';
import { readBody } from '$lib/server/http/body';
import { requireUuid } from '$lib/server/http/params';
import { championshipSchema } from '$lib/server/schemas/championships';

const NOT_FOUND = 'Championship not found';

export async function GET({ params }: RequestEvent): Promise<Response> {
	const championship = await fetchChampionship(requireUuid(params.id));
	if (!championship) throw error(404, NOT_FOUND);
	return json(championship);
}

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireUuid(event.params.id);
	const { name } = await readBody(event, championshipSchema);
	if (!(await renameChampionship(id, name))) throw error(404, NOT_FOUND);
	return json({ id, name });
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	if (!(await deleteChampionship(requireUuid(event.params.id)))) throw error(404, NOT_FOUND);
	return new Response(null, { status: 204 });
}
