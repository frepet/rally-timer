import { error, json, type RequestEvent } from '@sveltejs/kit';

import { relayCloseAt, relayEndError, relayResumeError } from '$lib/domain/relay/adminRules';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { sql as db } from '$lib/server/db';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { fetchLatestRelayPass, fetchRelayConfig } from '$lib/server/relay/relayData';

/** End the race: unfinished teams become DNF; later passes are ignored. */
export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	return db.begin(async (tx) => {
		const sql = tx as unknown as typeof db;
		const appEvent = await requireMutableEvent(event.url, 'relay', sql);
		const reason = relayEndError(await fetchRelayConfig(appEvent.id, sql));
		if (reason) throw error(409, reason);
		const closedAt = relayCloseAt(Date.now(), await fetchLatestRelayPass(appEvent.id, sql));
		await sql`UPDATE relay SET closed_at = ${closedAt} WHERE event_id = ${appEvent.id}`;
		return json({ closed_at: closedAt });
	});
}

/** Undo an end: every pass is kept, so the race continues as if never ended. */
export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	return db.begin(async (tx) => {
		const sql = tx as unknown as typeof db;
		const appEvent = await requireMutableEvent(event.url, 'relay', sql);
		const reason = relayResumeError(await fetchRelayConfig(appEvent.id, sql));
		if (reason) throw error(409, reason);
		await sql`UPDATE relay SET closed_at = NULL WHERE event_id = ${appEvent.id}`;
		return json({ resumed: true });
	});
}
