import { error, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { removeFromChampionship } from '$lib/server/championships/championshipQueries';
import { requireUuid } from '$lib/server/http/params';

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { id, rallyId } = event.params;
	if (!(await removeFromChampionship(requireUuid(id), requireUuid(rallyId))))
		throw error(404, 'Rally not found in this championship');
	return new Response(null, { status: 204 });
}
