import { error, json, type RequestEvent } from '@sveltejs/kit';

import { buildChampionshipStandings } from '$lib/domain/championships/championshipStandings';
import {
	championshipExists,
	fetchChampionshipResults
} from '$lib/server/championships/championshipQueries';
import { requireUuid } from '$lib/server/http/params';

export async function GET({ params }: RequestEvent): Promise<Response> {
	const id = requireUuid(params.id);
	if (!(await championshipExists(id))) throw error(404, 'Championship not found');
	return json(buildChampionshipStandings(await fetchChampionshipResults(id)));
}
