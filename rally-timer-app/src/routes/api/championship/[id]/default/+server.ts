import { error, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import {
	championshipExists,
	clearDefaultChampionship,
	setDefaultChampionship
} from '$lib/server/championships/championshipQueries';
import { requireUuid } from '$lib/server/http/params';

export async function PUT(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireUuid(event.params.id);
	if (!(await championshipExists(id))) throw error(404, 'Championship not found');
	await setDefaultChampionship(id);
	return new Response(null, { status: 204 });
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	await clearDefaultChampionship(requireUuid(event.params.id));
	return new Response(null, { status: 204 });
}
