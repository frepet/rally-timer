import { json, type RequestEvent } from '@sveltejs/kit';

import { requireEvent } from '$lib/server/events/eventContext';
import { fetchLeaderboard } from '$lib/server/rallycross/leaderboardQueries';

export async function GET({ url }: RequestEvent): Promise<Response> {
	const { id } = await requireEvent(url, 'rallycross');
	return json(await fetchLeaderboard(id));
}
