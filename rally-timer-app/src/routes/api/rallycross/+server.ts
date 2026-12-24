import { json, type RequestEvent } from '@sveltejs/kit';

import type { RallycrossState } from '$lib/contracts/rallycross';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import {
	requireEvent,
	requireMutableEvent,
	selectedEventId
} from '$lib/server/events/eventContext';
import { releaseForMove } from '$lib/server/gates/gateMove';
import { fetchGateName } from '$lib/server/gates/gateQueries';
import { readBody } from '$lib/server/http/body';
import {
	fetchRallycrossConfig,
	resetRallycross,
	updateRallycrossConfig
} from '$lib/server/rallycross/configQueries';
import { fetchActiveHeat, fetchHeatSummaries } from '$lib/server/rallycross/heatQueries';
import { rallycrossConfigSchema } from '$lib/server/schemas/rallycross';
import { inTransaction } from '$lib/server/transaction';

export async function GET({ url }: RequestEvent): Promise<Response> {
	const { id } = await requireEvent(url, 'rallycross');
	const config = await fetchRallycrossConfig(id);
	const state: RallycrossState = {
		...config,
		gate_name: await fetchGateName(config.gate_id),
		heats: await fetchHeatSummaries(id),
		active_heat: await fetchActiveHeat(id)
	};
	return json(state);
}

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { move_gate, ...update } = await readBody(event, rallycrossConfigSchema);
	const config = await inTransaction(async (tx) => {
		if (move_gate && update.gate_id)
			await releaseForMove(tx, update.gate_id, selectedEventId(event.url));
		const { id } = await requireMutableEvent(event.url, 'rallycross', tx);
		await updateRallycrossConfig(tx, id, update);
		return fetchRallycrossConfig(id, tx);
	});
	return json({ updated: true, ...config });
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	await inTransaction(async (tx) => {
		const { id } = await requireMutableEvent(event.url, 'rallycross', tx);
		await resetRallycross(tx, id);
	});
	return json({ cleared: true });
}
