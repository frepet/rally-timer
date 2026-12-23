import { error, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import {
	championshipExists,
	toggleDefaultChampionship
} from '$lib/server/championships/championshipQueries';
import { requireUuid } from '$lib/server/http/params';

export async function PUT(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireUuid(event.params.id);
	if (!(await championshipExists(id))) throw error(404, 'Championship not found');
	await toggleDefaultChampionship(id);
	return new Response(null, { status: 204 });
}
