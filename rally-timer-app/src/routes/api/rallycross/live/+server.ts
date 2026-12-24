import { json, type RequestEvent } from '@sveltejs/kit';

import type { LiveHeatResponse } from '$lib/contracts/rallycross';
import { requireEvent } from '$lib/server/events/eventContext';
import { fetchRallycrossConfig } from '$lib/server/rallycross/configQueries';
import { fetchLiveHeat } from '$lib/server/rallycross/heatResultQueries';

const NO_LIVE_HEAT: LiveHeatResponse = { heat: null, results: [] };

export async function GET({ url }: RequestEvent): Promise<Response> {
	const { id } = await requireEvent(url, 'rallycross');
	const { cooldown_ms } = await fetchRallycrossConfig(id);
	return json((await fetchLiveHeat(id, cooldown_ms)) ?? NO_LIVE_HEAT);
}
