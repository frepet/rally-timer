import { error, json, type RequestEvent } from '@sveltejs/kit';

import { heatCreateError } from '$lib/domain/rallycross/heatRules';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { areParticipants } from '$lib/server/events/participantQueries';
import { readBody } from '$lib/server/http/body';
import { fetchRallycrossConfig } from '$lib/server/rallycross/configQueries';
import { createHeat, fetchActiveHeat } from '$lib/server/rallycross/heatQueries';
import { heatCreateSchema } from '$lib/server/schemas/rallycross';
import { inTransaction } from '$lib/server/transaction';

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { driver_ids } = await readBody(event, heatCreateSchema);
	const heat = await inTransaction(async (tx) => {
		const { id } = await requireMutableEvent(event.url, 'rallycross', tx);
		if (!(await areParticipants(tx, id, driver_ids)))
			throw error(400, 'Every driver must be an event participant');
		const refusal = heatCreateError((await fetchActiveHeat(id, tx)) !== null);
		if (refusal) throw error(409, refusal);
		const { required_laps } = await fetchRallycrossConfig(id, tx);
		return createHeat(tx, id, required_laps, driver_ids);
	});
	return json(heat, { status: 201 });
}
