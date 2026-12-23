import { json } from '@sveltejs/kit';

import { listSubmittedRallies } from '$lib/server/championships/submittedRallyQueries';

export async function GET(): Promise<Response> {
	return json(await listSubmittedRallies());
}
