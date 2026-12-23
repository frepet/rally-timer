import { json, type RequestEvent } from '@sveltejs/kit';

import { requireEvent } from '$lib/server/events/eventContext';
import { fetchRallyBundle } from '$lib/server/rally/bundleQueries';

export async function GET({ url }: RequestEvent): Promise<Response> {
	const { id } = await requireEvent(url, 'rally');
	return json(await fetchRallyBundle(id));
}
