import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requestedHeat, requestedMutableHeat } from '$lib/server/events/nestedResource';
import { deleteHeat, fetchHeat, fetchHeatEntries } from '$lib/server/rallycross/heatQueries';
import { inTransaction } from '$lib/server/transaction';

export async function GET(event: RequestEvent): Promise<Response> {
	const { id } = await requestedHeat(event);
	return json({ ...(await fetchHeat(id)), entries: await fetchHeatEntries(id) });
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	await inTransaction(async (tx) => {
		const heat = await requestedMutableHeat(event, tx);
		await deleteHeat(tx, heat.id);
	});
	return json({ deleted: true });
}
