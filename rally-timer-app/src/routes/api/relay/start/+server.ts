import { error, json, type RequestEvent } from '@sveltejs/kit';

import { relayResetError, relayStartError } from '$lib/domain/relay/adminRules';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { sql as db } from '$lib/server/db';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { fetchRelayConfig, fetchRelayTeams } from '$lib/server/relay/relayData';

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	return db.begin(async (tx) => {
		const sql = tx as unknown as typeof db;
		const appEvent = await requireMutableEvent(event.url, 'relay', sql);
		const config = await fetchRelayConfig(appEvent.id, sql);
		const teams = await fetchRelayTeams(appEvent.id, sql);
		const reason = relayStartError(
			config,
			teams.map((t) => t.members.length)
		);
		if (reason) throw error(409, reason);
		const now = Date.now();
		await sql`UPDATE relay SET started_at = ${now}, closed_at = NULL WHERE event_id = ${appEvent.id}`;
		return json({ started_at: now });
	});
}

/** Reset the race to not started. Captured passes are kept and count again after a new start. */
export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	return db.begin(async (tx) => {
		const sql = tx as unknown as typeof db;
		const appEvent = await requireMutableEvent(event.url, 'relay', sql);
		const reason = relayResetError(await fetchRelayConfig(appEvent.id, sql));
		if (reason) throw error(409, reason);
		await sql`UPDATE relay SET started_at = NULL, closed_at = NULL WHERE event_id = ${appEvent.id}`;
		return json({ reset: true });
	});
}
